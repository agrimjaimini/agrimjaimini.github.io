import Frame from '@/components/home/Frame';

/** The homepage and the lists share one frame, so the field runs on between them. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return <Frame>{children}</Frame>;
}
