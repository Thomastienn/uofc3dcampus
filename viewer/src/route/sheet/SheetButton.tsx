import { Button } from "@astryxdesign/core/Button";
import { Printer } from "lucide-react";
import { size } from "../../ui/Header";

/** Opens the directions sheet from a card; apart from the panel, which loads when first opened. */
export const SheetButton = ({ onClick }: { onClick: () => void }) => <Button size={size} width="100%" variant="secondary" label="Print directions" icon={<Printer size={16} />} onClick={onClick} />;
