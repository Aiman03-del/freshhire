import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ARTICLES, getArticleBySlug } from "@/data/articles";
import { SITE_URL } from "@/lib/site";

export function generateStaticParams() {
  return ARTICLES.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const article = getArticleBySlug(params.slug);
  if (!article) return { title: "Article not found — FreshHire" };
  const url = `${SITE_URL}/blog/${article.slug}`;
  return {
    title: `${article.title} — FreshHire`,
    description: article.description,
    alternates: { canonical: url },
    openGraph: {
      title: `${article.title} — FreshHire`,
      description: article.description,
      url,
      type: "article",
      publishedTime: article.date,
      images: [
        {
          url: "/og.png",
          width: 1200,
          height: 630,
          alt: "FreshHire — Your first job starts here.",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${article.title} — FreshHire`,
      description: article.description,
      images: ["/og.png"],
    },
  };
}

export default function ArticlePage({ params }: { params: { slug: string } }) {
  const article = getArticleBySlug(params.slug);
  if (!article) notFound();

  // schema.org BlogPosting JSON-LD.
  const jsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: article.title,
    description: article.description,
    datePublished: article.date,
    author: {
      "@type": "Organization",
      name: "FreshHire",
      url: SITE_URL,
    },
    publisher: {
      "@type": "Organization",
      name: "FreshHire",
      url: SITE_URL,
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `${SITE_URL}/blog/${article.slug}`,
    },
  }).replace(/</g, "\\u003c");

  return (
    <div className="container page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <Link href="/blog" className="back-link">
        <ArrowLeft size={15} /> Back to the blog
      </Link>

      <h1>{article.title}</h1>
      <p className="article-meta">
        {article.dateLabel} · {article.readMinutes} min read
      </p>
      <p>
        <strong>{article.description}</strong>
      </p>

      {article.sections.map((s) => (
        <section key={s.heading}>
          <h2>{s.heading}</h2>
          {s.paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
          {s.bullets && (
            <ul>
              {s.bullets.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          )}
        </section>
      ))}

      <p style={{ marginTop: 32 }}>
        Looking for a first job?{" "}
        <Link href="/">Browse fresher-friendly jobs on FreshHire</Link>.
      </p>
    </div>
  );
}
