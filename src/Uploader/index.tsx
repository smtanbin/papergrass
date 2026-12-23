import * as React from 'react';
import { cx, useControlled, mergeRefs } from '../internal/utils';
import { BaseProps } from '../internal/component';
import { CloseIcon, FileIcon, UploadIcon } from '../internal/icons';
import { useCustom } from '../CustomProvider';
import { Button } from '../Button';

export interface FileType {
  name?: string;
  fileKey?: number | string;
  blobFile?: File;
  status?: 'inited' | 'uploading' | 'error' | 'finished';
  progress?: number;
  url?: string;
}
export interface UploaderHandle { root: HTMLDivElement | null; start: (file?: FileType) => void }
export interface UploaderProps extends Omit<BaseProps, 'onChange' | 'onError' | 'onProgress'> {
  /** Upload URL. */
  action: string;
  accept?: string; multiple?: boolean; disabled?: boolean; readOnly?: boolean; plaintext?: boolean;
  autoUpload?: boolean; draggable?: boolean; removable?: boolean; withCredentials?: boolean;
  disabledFileItem?: boolean; disableMultipart?: boolean;
  fileList?: FileType[]; defaultFileList?: FileType[];
  fileListVisible?: boolean;
  data?: Record<string, string | Blob>;
  name?: string;
  headers?: Record<string, string>;
  method?: string; timeout?: number;
  listType?: 'text' | 'picture-text' | 'picture';
  maxPreviewFileSize?: number;
  toggleAs?: React.ElementType;
  shouldQueueUpdate?: (fileList: FileType[], newFile: FileType[] | FileType) => boolean | Promise<boolean>;
  shouldUpload?: (file: FileType) => boolean | Promise<boolean>;
  onChange?: (fileList: FileType[]) => void;
  onUpload?: (file: FileType) => void;
  onReupload?: (file: FileType) => void;
  onPreview?: (file: FileType, event: React.SyntheticEvent) => void;
  onError?: (status: { type: 'error' | 'timeout' | 'abort'; response?: any }, file: FileType) => void;
  onSuccess?: (response: any, file: FileType) => void;
  onProgress?: (percent: number, file: FileType) => void;
  onRemove?: (file: FileType) => void;
  onCompletion?: () => void;
  renderFileInfo?: (file: FileType, element: React.ReactNode) => React.ReactNode;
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
          ? React.cloneElement(React.Children.only(children) as React.ReactElement<{ onClick?: () => void; tabIndex?: number }>, { onClick: open, tabIndex: 0 })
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
