"use client";

import { useState } from "react";
import { Check, Facebook, Link2, MessageCircle, Share2, Twitter } from "lucide-react";

export default function ShareButtons({ title, url }: { title: string; url: string }) {
  const [copied, setCopied] = useState(false);

  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Fallback for older browsers / non-secure contexts.
      const ta = document.createElement("textarea");
      ta.value = url;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  async function nativeShare() {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title, text: title, url });
      } catch {
        // The user dismissed the share sheet — do nothing.
      }
    } else {
      copyLink();
    }
  }

  return (
    <div className="share-row">
      <span className="share-label">Share this job</span>
      <button type="button" className="share-btn" onClick={nativeShare} aria-label="Share this job">
        <Share2 size={16} /> Share
      </button>
      <a
        className="share-btn"
        href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Share on Facebook"
      >
        <Facebook size={16} /> Facebook
      </a>
      <a
        className="share-btn"
        href={`https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Share on X"
      >
        <Twitter size={16} /> X
      </a>
      <a
        className="share-btn"
        href={`https://wa.me/?text=${encodedTitle}%20${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Share on WhatsApp"
      >
        <MessageCircle size={16} /> WhatsApp
      </a>
      <button type="button" className="share-btn" onClick={copyLink} aria-label="Copy job link">
        {copied ? <Check size={16} /> : <Link2 size={16} />}
        {copied ? "Copied!" : "Copy link"}
      </button>
    </div>
  );
}
