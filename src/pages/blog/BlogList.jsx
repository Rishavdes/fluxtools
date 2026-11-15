import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { parseFrontmatter } from '../../utils/markdownParser';
import { Calendar, User, ArrowRight } from 'lucide-react';

export default function BlogList() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPosts = async () => {
      try {
        const modules = import.meta.glob('../../content/blog/*.md', { query: '?raw', import: 'default' });
        
        const loadedPosts = [];
        for (const path in modules) {
          const content = await modules[path]();
          const { data } = parseFrontmatter(content);
          const slug = path.split('/').pop().replace('.md', '');
          loadedPosts.push({ slug, ...data, isStatic: true });
        }
        
        // Fetch from API
        try {
          const API_BASE = import.meta.env.VITE_API_BASE_URL ? `${import.meta.env.VITE_API_BASE_URL}/api` : (import.meta.env.PROD ? '/api' : `http://${window.location.hostname === 'localhost' ? '127.0.0.1' : window.location.hostname}:8000/api`);
          const apiRes = await fetch(`${API_BASE}/blogs`);
          if (apiRes.ok) {
             const apiPosts = await apiRes.json();
             apiPosts.forEach(p => loadedPosts.push({ ...p, isStatic: false }));
          }
        } catch (e) {
          console.error("Error loading DB posts", e);
        }
        
        // Sort by date descending
        loadedPosts.sort((a, b) => new Date(b.date) - new Date(a.date));
        
        // Deduplicate by slug (API wins if duplicate)
        const uniquePosts = [];
        const seenSlugs = new Set();
        for (const p of loadedPosts) {
            if (!seenSlugs.has(p.slug)) {
                seenSlugs.add(p.slug);
                uniquePosts.push(p);
            }
        }

        setPosts(uniquePosts);
      } catch (error) {
        console.error("Error loading blog posts:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchPosts();
  }, []);

  return (
    <div className="fade-in" style={{ maxWidth: 1000, margin: '0 auto', padding: '40px 20px' }}>
      <Helmet>
        <title>Blog & Updates — FluxTools</title>
        <meta name="description" content="Read the latest product updates, tutorials, and insights on document productivity and AI coding tools from the FluxTools team." />
      </Helmet>

      <div style={{ textAlign: 'center', marginBottom: 60 }}>
        <h1 style={{ fontSize: '2.5rem', fontWeight: 800, marginBottom: 16 }}>FluxTools Blog</h1>
        <p style={{ fontSize: '1.1rem', color: 'var(--text-secondary)', maxWidth: 600, margin: '0 auto' }}>
          Discover product updates, tutorials, and deep-dives into our AI-powered document and developer tools.
        </p>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}>
          <div className="spinner" style={{ width: 40, height: 40, border: '3px solid var(--accent)', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 32 }}>
          {posts.map(post => (
            <Link key={post.slug} to={`/blog/${post.slug}`} style={{ textDecoration: 'none', color: 'inherit' }}>
              <div style={{ 
                background: 'var(--bg-secondary)', 
                borderRadius: 16, 
                overflow: 'hidden',
                border: '1px solid var(--border)',
                transition: 'transform 0.2s, box-shadow 0.2s',
                height: '100%',
                display: 'flex',
                flexDirection: 'column'
              }}
              onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = '0 12px 24px rgba(0,0,0,0.1)'; }}
              onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = 'none'; }}
              >
                {post.image && (
                  <div style={{ height: 180, width: '100%', overflow: 'hidden' }}>
                    <img src={post.image} alt={post.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                )}
                
                <div style={{ padding: 24, flex: 1, display: 'flex', flexDirection: 'column' }}>
                  {post.category && (
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>
                      {post.category}
                    </span>
                  )}
                  <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: 12, lineHeight: 1.4 }}>
                    {post.title}
                  </h2>
                  <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 20, flex: 1 }}>
                    {post.description}
                  </p>
                  
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: 16, borderTop: '1px solid var(--border)', fontSize: '0.8rem', color: 'var(--text-tertiary)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Calendar size={14} /> {post.date}</span>
                    </div>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--accent)', fontWeight: 600 }}>Read <ArrowRight size={14} /></span>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
