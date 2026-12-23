import type { ReactNode } from "react";

// Keep the form values mounted, but remove hidden controls from layout and Tab order.
const AnimatedArea = ({ children, formWatch }: { children: ReactNode; formWatch?: boolean }) => (
  <div hidden={!formWatch}>{children}</div>
);

export default AnimatedArea;
