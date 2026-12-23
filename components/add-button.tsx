import type { ReactNode } from "react";
import { Button } from "./ui/button";
import { Plus } from "lucide-react";

interface AddButtonProps { children: ReactNode; onClick: () => void }
const AddButton = ({ children, onClick }: AddButtonProps) => (
  <Button type="button" variant="outline" className="h-11 w-full" onClick={onClick}>
    <Plus aria-hidden="true" className="size-5" strokeWidth={1.75} />{children}
  </Button>
);

export default AddButton;
