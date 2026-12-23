import { Button } from "./ui/button";
import { Trash2Icon } from "lucide-react";

interface RemoveIconButtonProps { onClick: () => void; className?: string; label?: string }
const RemoveIconButton = ({ onClick, className, label = "Удалить" }: RemoveIconButtonProps) => (
  <Button type="button" variant="ghost" onClick={onClick} size="icon" aria-label={label} className={`size-11 md:size-11 shrink-0 text-muted-foreground hover:bg-error-surface hover:text-error-foreground ${className ?? ""}`}>
    <Trash2Icon aria-hidden="true" className="size-5" strokeWidth={1.75} />
  </Button>
);

export default RemoveIconButton;
