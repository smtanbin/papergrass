import { HStack, Progress, ProgressCircle } from 'papergrass';

export default function Demo() {
  return (
    <div>
      <Progress.Line percent={45} status="active" />
      <Progress.Line percent={100} status="success" />
      <HStack spacing={24}><Progress.Circle percent={70} width={90} /><ProgressCircle percent={40} gapDegree={70} gapPosition="bottom" width={90} /></HStack>
    </div>
  );
}
