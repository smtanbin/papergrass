import { Breadcrumb } from 'papergrass';

export default function Demo() {
  return (
    <Breadcrumb><Breadcrumb.Item href="#/">Home</Breadcrumb.Item><Breadcrumb.Item href="#/Breadcrumb">Library</Breadcrumb.Item><Breadcrumb.Item active>Page</Breadcrumb.Item></Breadcrumb>
  );
}
