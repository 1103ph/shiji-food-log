import { PageHeader } from "../components/PageHeader";

interface PlaceholderPageProps {
  eyebrow: string;
  title: string;
  description: string;
}

export function PlaceholderPage({ eyebrow, title, description }: PlaceholderPageProps) {
  return (
    <div className="page">
      <PageHeader eyebrow={eyebrow} title={title} description={description} />
      <section className="empty-card">
        <p>这一部分正在搭建中。</p>
      </section>
    </div>
  );
}