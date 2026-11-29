import { toPersianDigits } from "../../utils/persianDigits";

interface Props {
  value: number | string;
}

export default function FaNum({ value }: Props) {
  return <>{toPersianDigits(value)}</>;
}
