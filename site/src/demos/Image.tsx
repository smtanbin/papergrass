import { Image } from 'papergrass';

export default function Demo() {
  return (
    <Image rounded bordered width={160} height={100} src="missing.png" fallbackSrc="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='100'%3E%3Crect width='100%25' height='100%25' fill='%23bfe3d2'/%3E%3C/svg%3E" alt="Green placeholder" />
  );
}
