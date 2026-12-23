import { Steps } from 'papergrass';

export default function Demo() {
  return (
    <Steps current={1}><Steps.Item title="Draft" /><Steps.Item title="Review" /><Steps.Item title="Publish" /></Steps>
  );
}
