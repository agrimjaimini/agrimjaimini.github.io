import { projectItems } from '@/components/Projects';

const order = ['Trellis', 'Lore', 'Trace-Accel', 'EuclidRL', 'DPO Alignment Stack', 'OCaml-Git'];
/** The projects on the homepage, in order. */
export const featured = order.map((key) => projectItems.find((item) => item.key === key)!);
export const short = (key: string) => (key === 'DPO Alignment Stack' ? 'DPO' : key);
