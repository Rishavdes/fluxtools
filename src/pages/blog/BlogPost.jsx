import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { atomDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { parseFrontmatter } from '../../utils/markdownParser';
import { Calendar, User, ArrowLeft } from 'lucide-react';

export default function BlogPost() {
  const { slug } = useParams();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchPost = async () => {
      try {
        const modules = import.meta.glob('../../content/blog/*.md', { query: '?raw', import: 'default' });
        const filePath = `../../content/blog/${slug}.md`;
        
        if (modules[filePath]) {
          const content = await modules[filePath]();
          const { data, content: markdownBody } = parseFrontmatter(content);
          
          setPost({
            ...data,
            markdownBody
          });
        } else {
          // Fallback to API for DB-stored posts
          const API_BASE = import.meta.env.VITE_API_BASE_URL ? `${import.meta.env.VITE_API_BASE_URL}/api` : (import.meta.env.PROD ? '/api' : `http://${window.location.hostname === 'localhost' ? '127.0.0.1' : window.location.hostname}:8000/api`);
          const apiRes = await fetch(`${API_BASE}/blogs/${slug}`);
          if (apiRes.ok) {
              const apiData = await apiRes.json();
              setPost({
                  title: apiData.title,
                  description: apiData.description,
                  date: apiData.date,
                  category: apiData.category,
                  author: apiData.author,
                  image: apiData.image,
                  markdownBody: apiData.content
              });
          } else {
              setError('Post not found');
          }
        }
      } catch (err) {
        setError('Error loading post');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchPost();
  }, [slug]);

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '100px 20px' }}>
        <div className="spinner" style={{ width: 40, height: 40, border: '3px solid var(--accent)', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
      </div>
    );
  }

  if (error || !post) {
    return (
      <div style={{ textAlign: 'center', padding: '100px 20px' }}>
        <h2>{error || 'Post not found'}</h2>
        <Link to="/blog" style={{ color: 'var(--accent)', textDecoration: 'none', marginTop: 20, display: 'inline-block' }}>
          ← Back to Blog
        </Link>
      </div>
    );
  }

  const canonicalUrl = `https://fluxtools.app/blog/${slug}`;

  // Article Schema
  const articleSchema = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "mainEntityOfPage": {
      "@type": "WebPage",
      "@id": canonicalUrl
    },
    "headline": post.title,
    "description": post.description,
    "image": post.image || "https://fluxtools.app/og-image.png",
    "author": {
      "@type": "Organization",
      "name": post.author || "FluxTools Team"
    },
    "publisher": {
      "@type": "Organization",
      "name": "FluxTools",
      "logo": {
        "@type": "ImageObject",
        "url": "https://fluxtools.app/favicon-192x192.png"
      }
    },
    "datePublished": post.date
  });

  return (
    <div className="fade-in">
      <Helmet>
        <title>{post.title} | FluxTools Blog</title>
        <meta name="description" content={post.description} />
        <link rel="canonical" href={canonicalUrl} />
        <meta property="og:title" content={`${post.title} | FluxTools Blog`} />
        <meta property="og:description" content={post.description} />
        <meta property="og:type" content="article" />
        <meta property="og:url" content={canonicalUrl} />
        {post.image && <meta property="og:image" content={post.image} />}
        <meta name="twitter:card" content="summary_large_image" />
        <script type="application/ld+json">{articleSchema}</script>
      </Helmet>

      {/* Header Image */}
      {post.image && (
        <div style={{ width: '100%', minHeight: '40vh', maxHeight: 600, overflow: 'hidden', position: 'relative', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, transparent, rgba(0,0,0,0.85))', zIndex: 1 }} />
          <img src={post.image} alt={post.title} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', zIndex: 0 }} />
          
          <div style={{ position: 'relative', width: '100%', padding: '60px 20px 40px', zIndex: 2 }}>
            <div style={{ maxWidth: 800, margin: '0 auto' }}>
              <Link to="/blog" style={{ color: 'rgba(255,255,255,0.8)', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.9rem', marginBottom: 20, fontWeight: 600 }}>
                <ArrowLeft size={16} /> Back to Blog
              </Link>
              {post.category && (
                <div style={{ marginBottom: 12 }}>
                  <span style={{ background: 'var(--accent)', color: '#fff', padding: '4px 12px', borderRadius: 20, fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    {post.category}
                  </span>
                </div>
              )}
              <h1 style={{ color: '#fff', fontSize: 'clamp(2rem, 5vw, 3.5rem)', fontWeight: 800, lineHeight: 1.2, marginBottom: 16 }}>
                {post.title}
              </h1>
              <div style={{ display: 'flex', alignItems: 'center', gap: 24, color: 'rgba(255,255,255,0.8)', fontSize: '0.9rem' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Calendar size={16} /> {post.date}</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><User size={16} /> {post.author || 'FluxTools Team'}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Content */}
      <div style={{ maxWidth: 800, margin: '0 auto', padding: '60px 20px' }}>
        
        {!post.image && (
          <div style={{ marginBottom: 40, borderBottom: '1px solid var(--border)', paddingBottom: 40 }}>
             <Link to="/blog" style={{ color: 'var(--text-secondary)', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.9rem', marginBottom: 20, fontWeight: 600 }}>
                <ArrowLeft size={16} /> Back to Blog
              </Link>
             {post.category && (
                <div style={{ marginBottom: 12 }}>
                  <span style={{ background: 'var(--accent)', color: '#fff', padding: '4px 12px', borderRadius: 20, fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    {post.category}
                  </span>
                </div>
              )}
            <h1 style={{ fontSize: '2.5rem', fontWeight: 800, lineHeight: 1.2, marginBottom: 16 }}>
              {post.title}
            </h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: 24, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Calendar size={16} /> {post.date}</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><User size={16} /> {post.author || 'FluxTools Team'}</span>
            </div>
          </div>
        )}

        <div className="blog-content" style={{ fontSize: '1.1rem', lineHeight: 1.8, color: 'var(--text-primary)' }}>
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              h2: ({node, ...props}) => <h2 style={{ marginTop: '2em', marginBottom: '0.8em', fontSize: '1.8rem', fontWeight: 700 }} {...props} />,
              h3: ({node, ...props}) => <h3 style={{ marginTop: '1.5em', marginBottom: '0.8em', fontSize: '1.4rem', fontWeight: 700 }} {...props} />,
              p: ({node, ...props}) => <p style={{ marginBottom: '1.5em' }} {...props} />,
              ul: ({node, ...props}) => <ul style={{ marginBottom: '1.5em', paddingLeft: '1.5em' }} {...props} />,
              ol: ({node, ...props}) => <ol style={{ marginBottom: '1.5em', paddingLeft: '1.5em' }} {...props} />,
              li: ({node, ...props}) => <li style={{ marginBottom: '0.5em' }} {...props} />,
              a: ({node, ...props}) => <a style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: 500 }} {...props} />,
              blockquote: ({node, ...props}) => (
                <blockquote style={{ borderLeft: '4px solid var(--accent)', margin: '1.5em 0', padding: '0.5em 0 0.5em 1.5em', background: 'var(--bg-secondary)', borderRadius: '0 8px 8px 0', color: 'var(--text-secondary)', fontStyle: 'italic' }} {...props} />
              ),
              code({node, inline, className, children, ...props}) {
                const match = /language-(\w+)/.exec(className || '');
                return !inline && match ? (
                  <SyntaxHighlighter
                    style={atomDark}
                    language={match[1]}
                    PreTag="div"
                    customStyle={{ borderRadius: 8, padding: 20, margin: '1.5em 0', fontSize: '0.9rem' }}
                    {...props}
                  >
                    {String(children).replace(/\n$/, '')}
                  </SyntaxHighlighter>
                ) : (
                  <code style={{ background: 'var(--bg-secondary)', padding: '0.2em 0.4em', borderRadius: 4, fontSize: '0.9em', fontFamily: 'monospace' }} {...props}>
                    {children}
                  </code>
                );
              }
            }}
          >
            {post.markdownBody}
          </ReactMarkdown>
        </div>
      </div>
      
      {/* Footer CTA */}
      <div style={{ background: 'var(--bg-secondary)', padding: '60px 20px', textAlign: 'center', borderTop: '1px solid var(--border)' }}>
        <h3 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: 16 }}>Ready to turbocharge your workflow?</h3>
        <p style={{ color: 'var(--text-secondary)', marginBottom: 24, maxWidth: 500, margin: '0 auto 24px' }}>Explore over 50 free, browser-based tools for documents, images, text, and code.</p>
        <Link to="/" className="btn btn-primary" style={{ padding: '12px 32px', fontSize: '1rem', borderRadius: 30 }}>
          Explore FluxTools Free
        </Link>
      </div>
    </div>
  );
}
