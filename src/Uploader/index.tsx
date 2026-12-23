import * as React from 'react';
import { cx, useControlled, mergeRefs } from '../internal/utils';
import { BaseProps } from '../internal/component';
import { CloseIcon, FileIcon, UploadIcon } from '../internal/icons';
import { useCustom } from '../CustomProvider';
import { Button } from '../Button';

export interface FileType {
  /** File name. */
  name?: string;
  /** Unique id of the file. */
  fileKey?: number | string;
  /** The browser File. */
  blobFile?: File;
  /** Upload state. */
  status?: 'inited' | 'uploading' | 'error' | 'finished';
  /** Percent uploaded. */
  progress?: number;
  /** Address of the uploaded file. */
  url?: string;
}
export interface UploaderHandle {
  /** The uploader element. */ root: HTMLDivElement | null;
  /** Starts uploading. */ start: (file?: FileType) => void }
export interface UploaderProps extends Omit<BaseProps, 'onChange' | 'onError' | 'onProgress'> {
  /** Upload URL. */
  action: string;
  /** File types offered in the dialog. */
  accept?: string;
  /** Several files can be chosen. */ multiple?: boolean;
  /** Blocks input. */ disabled?: boolean;
  /** Shows the files without allowing changes. */ readOnly?: boolean;
  /** Shows the files as text. */ plaintext?: boolean;
  /** Uploads as soon as files are chosen. */
  autoUpload?: boolean;
  /** Accepts dropped files. */ draggable?: boolean;
  /** Files can be removed. */ removable?: boolean;
  /** Sends cookies with the request. */ withCredentials?: boolean;
  /** Disables the listed files. */
  disabledFileItem?: boolean;
  /** Sends the raw file instead of form data. */ disableMultipart?: boolean;
  /** Files shown. */
  fileList?: FileType[];
  /** Initial files when uncontrolled. */ defaultFileList?: FileType[];
  /** Shows the list of files. */
  fileListVisible?: boolean;
  /** Extra fields sent with the file. */
  data?: Record<string, string | Blob>;
  /** File name. */
  name?: string;
  /** Request headers. */
  headers?: Record<string, string>;
  /** Request method. */
  method?: string;
  /** Milliseconds before giving up. */ timeout?: number;
  /** How files are listed. */
  listType?: 'text' | 'picture-text' | 'picture';
  /** Largest image previewed, in bytes. */
  maxPreviewFileSize?: number;
  /** Element or component that opens the dialog. */
  toggleAs?: React.ElementType;
  /** Return false to refuse the chosen files. */
  shouldQueueUpdate?: (fileList: FileType[], newFile: FileType[] | FileType) => boolean | Promise<boolean>;
  /** Return false to skip a file. */
  shouldUpload?: (file: FileType) => boolean | Promise<boolean>;
  /** Called when the file list changes. */
  onChange?: (fileList: FileType[]) => void;
  /** Called when an upload starts. */
  onUpload?: (file: FileType) => void;
  /** Called when a failed upload is retried. */
  onReupload?: (file: FileType) => void;
  /** Called when a file is clicked. */
  onPreview?: (file: FileType, event: React.SyntheticEvent) => void;
  /** Called when an upload fails. */
  onError?: (status: {
  /** Why it failed. */ type: 'error' | 'timeout' | 'abort';
  /** What the server sent. */ response?: any }, file: FileType) => void;
  /** Called when an upload finishes. */
  onSuccess?: (response: any, file: FileType) => void;
  /** Called as bytes are sent. */
  onProgress?: (percent: number, file: FileType) => void;
  /** Called when a file is removed. */
  onRemove?: (file: FileType) => void;
  /** Called when every upload is done. */
  onCompletion?: () => void;
  /** Custom text for a file. */
  renderFileInfo?: (file: FileType, element: React.ReactNode) => React.ReactNode;
  /** Custom thumbnail. */
  renderThumbnail?: (file: FileType, thumbnail: React.ReactNode) => React.ReactNode;
}

let fileSeq = 0;
export const Uploader = React.forwardRef<UploaderHandle, UploaderProps>(function Uploader(
  { as: As = 'div', classPrefix, className, action, accept, multiple, disabled, readOnly, plaintext, autoUpload = true, draggable, removable = true, withCredentials, disabledFileItem, disableMultipart, fileList, defaultFileList = [], fileListVisible = true, data = {}, name = 'file', headers = {}, method = 'POST', timeout = 0, listType = 'text', maxPreviewFileSize = 5 * 1024 * 1024, toggleAs: Toggle = Button, shouldQueueUpdate, shouldUpload, onChange, onUpload, onReupload, onPreview, onError, onSuccess, onProgress, onRemove, onCompletion, renderFileInfo, renderThumbnail, children, ...rest }, ref,
) {
  const { locale } = useCustom();
  const [files, setFiles] = useControlled(fileList, defaultFileList);
  const latest = React.useRef(files); latest.current = files;
  const root = React.useRef<HTMLDivElement>(null);
  const input = React.useRef<HTMLInputElement>(null);
  const requests = React.useRef(new Map<FileType['fileKey'], XMLHttpRequest>());
  const [over, setOver] = React.useState(false);
  const [previews, setPreviews] = React.useState<Record<string, string>>({});
  React.useEffect(() => () => requests.current.forEach(x => x.abort()), []);

  const update = (next: FileType[]) => { latest.current = next; setFiles(next); onChange?.(next); };
  const patch = (file: FileType, change: Partial<FileType>) => update(latest.current.map(f => (f.fileKey === file.fileKey ? { ...f, ...change } : f)));

  const send = async (file: FileType) => {
    if (!file.blobFile || (shouldUpload && !(await shouldUpload(file)))) return;
    const xhr = new XMLHttpRequest();
    requests.current.set(file.fileKey, xhr);
    xhr.open(method, action);
    xhr.withCredentials = !!withCredentials;
    xhr.timeout = timeout;
    Object.entries(headers).forEach(([k, v]) => xhr.setRequestHeader(k, v));
    const done = () => { requests.current.delete(file.fileKey); if (!requests.current.size) onCompletion?.(); };
    const fail = (type: 'error' | 'timeout' | 'abort') => { patch(file, { status: 'error' }); onError?.({ type, response: xhr.response }, file); done(); };
    xhr.upload.onprogress = e => { if (e.lengthComputable) { const p = Math.round((e.loaded / e.total) * 100); patch(file, { progress: p }); onProgress?.(p, file); } };
    xhr.onload = () => {
      if (xhr.status < 200 || xhr.status >= 300) return fail('error');
      let response: unknown = xhr.responseText;
      try { response = JSON.parse(xhr.responseText); } catch { /* plain text response */ }
      patch(file, { status: 'finished', progress: 100 }); onSuccess?.(response, file); done();
    };
    xhr.onerror = () => fail('error');
    xhr.ontimeout = () => fail('timeout');
    let body: FormData | File = file.blobFile;
    if (!disableMultipart) {
      body = new FormData();
      Object.entries(data).forEach(([k, v]) => (body as FormData).append(k, v));
      body.append(name, file.blobFile, file.name);
    }
    patch(file, { status: 'uploading', progress: 0 });
    onUpload?.(file);
    xhr.send(body);
  };

  const add = async (list: FileList | null) => {
    if (!list?.length || disabled || readOnly) return;
    const picked = Array.from(list).slice(0, multiple ? undefined : 1).map(f => ({ blobFile: f, name: f.name, status: 'inited' as const, fileKey: `pg-file-${++fileSeq}` }));
    if (shouldQueueUpdate && !(await shouldQueueUpdate(latest.current, multiple ? picked : picked[0]))) return;
    update([...latest.current, ...picked]);
    if (listType !== 'text' && typeof FileReader !== 'undefined') {
      picked.forEach(f => {
        if (!f.blobFile.type.startsWith('image/') || f.blobFile.size > maxPreviewFileSize) return;
        const reader = new FileReader();
        reader.onload = () => setPreviews(p => ({ ...p, [f.fileKey]: String(reader.result) }));
        reader.readAsDataURL(f.blobFile);
      });
    }
    if (autoUpload) picked.forEach(send);
  };

  React.useImperativeHandle(ref, () => ({
    get root() { return root.current; },
    start: (file?: FileType) => (file ? [file] : latest.current.filter(f => f.status === 'inited')).forEach(send),
  }));

  if (plaintext) return <ul className="pg-plaintext">{files.map(f => <li key={f.fileKey}>{f.name}</li>)}</ul>;
  const drop = draggable ? {
    onDragOver: (e: React.DragEvent) => { e.preventDefault(); setOver(true); },
    onDragLeave: () => setOver(false),
    onDrop: (e: React.DragEvent) => { e.preventDefault(); setOver(false); add(e.dataTransfer.files); },
  } : {};
  const open = () => input.current?.click();
  return (
    <As {...rest} ref={mergeRefs(root)} className={cx(classPrefix ?? 'pg-uploader', `pg-uploader-${listType}`, { 'pg-disabled': disabled }, className)}>
      <input ref={input} type="file" className="pg-sr-only" tabIndex={-1} aria-hidden="true" accept={accept} multiple={multiple} disabled={disabled}
        onChange={e => { add(e.target.files); e.target.value = ''; }} />
      <div className={cx('pg-uploader-trigger', { 'pg-dropzone': draggable, 'pg-over': over })} {...drop}>
        {children
          ? React.cloneElement(React.Children.only(children) as React.ReactElement<{
            /** Opens the file dialog. */ onClick?: () => void;
            /** Keyboard order. */ tabIndex?: number }>, { onClick: open, tabIndex: 0 })
          : <Toggle onClick={open} disabled={disabled || readOnly} startIcon={<UploadIcon />}>{locale.upload}</Toggle>}
      </div>
      {fileListVisible && !!files.length && (
        <ul className="pg-file-list">
          {files.map(file => {
            const thumb = listType !== 'text' && <span className="pg-file-thumb">{previews[file.fileKey!] || file.url ? <img src={previews[file.fileKey!] || file.url} alt="" /> : <FileIcon />}</span>;
            const label = <button type="button" className="pg-file-name" onClick={e => onPreview?.(file, e)}>{file.name}</button>;
            return (
              <li key={file.fileKey} className={cx('pg-file', file.status && `pg-file-${file.status}`)}>
                {thumb && (renderThumbnail ? renderThumbnail(file, thumb) : thumb)}
                <span className="pg-file-info">{renderFileInfo ? renderFileInfo(file, label) : label}
                  {file.status === 'uploading' && <progress max={100} value={file.progress ?? 0} aria-label={file.name} />}
                </span>
                {file.status === 'error' && <Button size="xs" appearance="link" onClick={() => { onReupload?.(file); send(file); }}>{locale.retry}</Button>}
                {removable && !readOnly && <button type="button" className="pg-close" aria-label={`${locale.remove} ${file.name ?? ''}`} disabled={disabled || disabledFileItem}
                  onClick={() => { requests.current.get(file.fileKey)?.abort(); requests.current.delete(file.fileKey); update(latest.current.filter(f => f.fileKey !== file.fileKey)); onRemove?.(file); }}><CloseIcon /></button>}
              </li>
            );
          })}
        </ul>
      )}
    </As>
  );
});
