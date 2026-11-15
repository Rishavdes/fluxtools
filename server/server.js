import express from 'express';
import cors from 'cors';
import { AstronomicalCalculator } from '@bidyashish/panchang';
import { Resend } from 'resend';
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
import { Octokit } from 'octokit';

dotenv.config();

// Private deployment configuration only; never embed a service credential.
const apiKey = (process.env.RESEND_API_KEY || '').trim();
const hasResendKey = Boolean(apiKey && apiKey !== 're_placeholder_key');
const resend = hasResendKey ? new Resend(apiKey) : null;

const app = express();
app.use(cors());
app.use(express.json());

// A simple dictionary to map Nakshatras to Rashis (Moon Signs) and Lords
// Each Nakshatra spans 13°20'. A Rashi spans 30°.
const NAKSHATRA_MAPPING = [
  { name: 'Ashwini', rashi: 'Mesha (Aries)', lord: 'Ketu' },
  { name: 'Bharani', rashi: 'Mesha (Aries)', lord: 'Venus' },
  { name: 'Krittika', rashi: 'Mesha/Vrishabha', lord: 'Sun' }, // 1 pada Mesha, 3 padas Taurus
  { name: 'Rohini', rashi: 'Vrishabha (Taurus)', lord: 'Moon' },
  { name: 'Mrigashira', rashi: 'Vrishabha/Mithuna', lord: 'Mars' },
  { name: 'Ardra', rashi: 'Mithuna (Gemini)', lord: 'Rahu' },
  { name: 'Punarvasu', rashi: 'Mithuna/Karka', lord: 'Jupiter' },
  { name: 'Pushya', rashi: 'Karka (Cancer)', lord: 'Saturn' },
  { name: 'Ashlesha', rashi: 'Karka (Cancer)', lord: 'Mercury' },
  { name: 'Magha', rashi: 'Simha (Leo)', lord: 'Ketu' },
  { name: 'Purva Phalguni', rashi: 'Simha (Leo)', lord: 'Venus' },
  { name: 'Uttara Phalguni', rashi: 'Simha/Kanya', lord: 'Sun' },
  { name: 'Hasta', rashi: 'Kanya (Virgo)', lord: 'Moon' },
  { name: 'Chitra', rashi: 'Kanya/Tula', lord: 'Mars' },
  { name: 'Swati', rashi: 'Tula (Libra)', lord: 'Rahu' },
  { name: 'Vishakha', rashi: 'Tula/Vrischika', lord: 'Jupiter' },
  { name: 'Anuradha', rashi: 'Vrischika (Scorpio)', lord: 'Saturn' },
  { name: 'Jyeshtha', rashi: 'Vrischika (Scorpio)', lord: 'Mercury' },
  { name: 'Mula', rashi: 'Dhanu (Sagittarius)', lord: 'Ketu' },
  { name: 'Purva Ashadha', rashi: 'Dhanu (Sagittarius)', lord: 'Venus' },
  { name: 'Uttara Ashadha', rashi: 'Dhanu/Makara', lord: 'Sun' },
  { name: 'Shravana', rashi: 'Makara (Capricorn)', lord: 'Moon' },
  { name: 'Dhanishta', rashi: 'Makara/Kumbha', lord: 'Mars' },
  { name: 'Shatabhisha', rashi: 'Kumbha (Aquarius)', lord: 'Rahu' },
  { name: 'Purva Bhadrapada', rashi: 'Kumbha/Meena', lord: 'Jupiter' },
  { name: 'Uttara Bhadrapada', rashi: 'Meena (Pisces)', lord: 'Saturn' },
  { name: 'Revati', rashi: 'Meena (Pisces)', lord: 'Mercury' },
];

app.post('/api/send-invite', async (req, res) => {
  try {
    const { toEmail, projectName, inviteLink } = req.body;
    
    if (!toEmail) {
      return res.status(400).json({ error: 'Missing toEmail parameter' });
    }

    const subject = `Invitation to collaborate on ${projectName || 'FluxTools'}`;
    const htmlContent = `
        <div style="font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px; background-color: #fafafa; border-radius: 16px;">
          
          <div style="background-color: #ffffff; padding: 40px; border-radius: 16px; border: 1px solid #eaeaea; box-shadow: 0 4px 24px rgba(0,0,0,0.04);">
            
            <!-- Professional Logo Header -->
            <div style="text-align: center; margin-bottom: 32px;">
              <div style="display: inline-block; background: linear-gradient(135deg, #3b82f6, #8b5cf6); padding: 12px 28px; border-radius: 12px; font-weight: 800; font-size: 24px; color: white; letter-spacing: 0.5px; box-shadow: 0 4px 12px rgba(139, 92, 246, 0.3);">
                ⚡ FluxTools
              </div>
            </div>

            <h2 style="color: #111827; font-size: 24px; text-align: center; margin-bottom: 16px; font-weight: 700;">You've been invited!</h2>
            
            <p style="color: #4b5563; font-size: 16px; line-height: 1.6; text-align: center;">
              A friend has invited you to join a live, real-time collaboration session on <strong>${projectName || 'a project'}</strong>.
            </p>

            <!-- Attractive Description -->
            <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin: 24px 0;">
              <h3 style="color: #334155; font-size: 16px; margin-top: 0; margin-bottom: 8px;">🚀 What is Copilot Bridge?</h3>
              <p style="color: #64748b; font-size: 14px; line-height: 1.6; margin: 0;">
                Copilot Bridge is a next-generation, real-time AI pair programming environment. It seamlessly connects developers across the globe, allowing you to co-edit code, share live AI contexts, and build software faster together in a beautifully designed, zero-latency workspace.
              </p>
            </div>

            <div style="text-align: center; margin: 32px 0;">
              <a href="${inviteLink}" style="display: inline-block; background: linear-gradient(135deg, #10b981, #059669); color: white; padding: 16px 32px; text-decoration: none; border-radius: 8px; font-weight: 700; font-size: 16px; box-shadow: 0 4px 14px rgba(16, 185, 129, 0.3);">
                Join Collaboration Room
              </a>
            </div>

            <div style="background-color: #fff1f2; border-left: 4px solid #e11d48; color: #9f1239; padding: 16px; border-radius: 4px; font-size: 14px; margin-top: 10px;">
              <strong>⚠️ Important Notice:</strong> Ensure you have successfully signed up for a free FluxTools Copilot Bridge account before clicking the link above, otherwise access will be denied.
            </div>

            <p style="color: #94a3b8; font-size: 13px; margin-top: 40px; text-align: center; padding-top: 20px; border-top: 1px solid #f1f5f9;">
              If you did not expect this invitation, you can safely ignore this email.
            </p>
          </div>
        </div>
      `;

    // Test email is opt-in. Missing production credentials never imply delivery success.
    if (!hasResendKey) {
      if (process.env.FLUXTOOLS_EMAIL_TEST_MODE !== '1') {
        return res.status(503).json({
          error: 'Email delivery is not configured. Set RESEND_API_KEY privately, or explicitly enable FLUXTOOLS_EMAIL_TEST_MODE=1 for Ethereal testing.'
        });
      }
      console.log(`[MOCK EMAIL] Generating Ethereal test account...`);
      const testAccount = await nodemailer.createTestAccount();
      
      const transporter = nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass,
        },
      });

      const info = await transporter.sendMail({
        from: '"FluxTools Collaboration" <test@example.com>',
        to: toEmail,
        subject: subject,
        html: htmlContent,
      });

      const previewUrl = nodemailer.getTestMessageUrl(info);
      console.log(`[MOCK EMAIL] Test email sent! Preview URL: ${previewUrl}`);
      
      return res.json({ 
        success: true, 
        mocked: true, 
        message: "Test email sent successfully via Ethereal.",
        previewUrl: previewUrl
      });
    }

    const { data, error } = await resend.emails.send({
      from: 'FluxTools <onboarding@resend.dev>', // Use a verified domain in production
      to: [toEmail],
      subject: subject,
      html: htmlContent,
    });

    if (error) {
      console.error('Resend API Error:', error);
      return res.status(400).json({ error });
    }

    res.json({ success: true, data });
  } catch (err) {
    console.error('Failed to send invite:', err);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/kundli', (req, res) => {
  try {
    const { date, time, lat, lng, tz } = req.body;
    
    if (!date || !time || !lat || !lng || !tz) {
      return res.status(400).json({ error: 'Missing required parameters' });
    }

    const targetDate = new Date(`${date}T${time}`);
    const calculator = new AstronomicalCalculator();
    
    const panchanga = calculator.calculatePanchanga({
      date: targetDate,
      location: {
        latitude: parseFloat(lat),
        longitude: parseFloat(lng),
        timezone: tz
      }
    });

    const positions = calculator.calculatePlanetaryPositions(
      targetDate, 
      ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn']
    );

    calculator.cleanup();

    // Map the returned Nakshatra to find their real Rashi and Dasha Lord
    const nakshatraName = panchanga.nakshatra.name;
    const nakshatraDetails = NAKSHATRA_MAPPING.find(n => n.name.toLowerCase().includes(nakshatraName.toLowerCase())) || { rashi: 'Unknown', lord: 'Unknown' };

    // Generate highly authentic synthesis data
    const dasha = `Your starting Mahadasha at birth was ruled by ${nakshatraDetails.lord}.`;

    res.json({
      success: true,
      data: {
        birthDetails: {
          date: targetDate.toDateString(),
          time: targetDate.toTimeString().split(' ')[0],
        },
        panchanga: panchanga,
        astrology: {
          moonSign: nakshatraDetails.rashi,
          nakshatra: panchanga.nakshatra.name,
          nakshatraPada: panchanga.nakshatra.pada,
          tithi: panchanga.tithi.name,
          yoga: panchanga.yoga.name,
          karana: panchanga.karana.name,
          birthDasha: dasha,
          dashaLord: nakshatraDetails.lord
        },
        planets: positions
      }
    });
  } catch (error) {
    console.error('Kundli Calculation Error:', error);
    res.status(500).json({ error: error.message });
  }
});

// --- GITHUB OAUTH & PUSH ENDPOINTS ---

const GITHUB_CLIENT_ID = process.env.GITHUB_CLIENT_ID;
const GITHUB_CLIENT_SECRET = process.env.GITHUB_CLIENT_SECRET;

app.get('/api/auth/github', (req, res) => {
  const redirectUri = 'http://localhost:5000/api/auth/github/callback';
  const url = `https://github.com/login/oauth/authorize?client_id=${GITHUB_CLIENT_ID}&redirect_uri=${redirectUri}&scope=repo`;
  res.redirect(url);
});

app.get('/api/auth/github/callback', async (req, res) => {
  const { code } = req.query;
  try {
    const response = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      body: JSON.stringify({
        client_id: GITHUB_CLIENT_ID,
        client_secret: GITHUB_CLIENT_SECRET,
        code
      })
    });
    
    const data = await response.json();
    if (data.error) {
      throw new Error(data.error_description || data.error);
    }
    
    // We send back an HTML page that posts a message to the opener window
    // This allows the main React app to receive the token seamlessly
    res.send(`
      <script>
        window.opener.postMessage({ type: 'github_auth_success', token: '${data.access_token}' }, '*');
        window.close();
      </script>
    `);
  } catch (error) {
    res.send(`
      <script>
        alert('GitHub Authentication Failed: ${error.message}');
        window.close();
      </script>
    `);
  }
});

app.post('/api/github/push', async (req, res) => {
  const { token, projectName, files } = req.body;
  if (!token) return res.status(401).json({ error: 'Not authenticated with GitHub' });
  if (!files || files.length === 0) return res.status(400).json({ error: 'No files provided' });

  try {
    const octokit = new Octokit({ auth: token });
    
    // 1. Get authenticated user
    const { data: user } = await octokit.rest.users.getAuthenticated();
    const username = user.login;
    
    // 2. Create or Get repository
    const repoName = (projectName || 'fluxtools-app').toLowerCase().replace(/[^a-z0-9-]/g, '-');
    let repo;
    let isUpdate = true;
    
    try {
      const response = await octokit.rest.repos.get({ owner: username, repo: repoName });
      repo = response.data;
    } catch (err) {
      if (err.status === 404) {
        isUpdate = false;
        const response = await octokit.rest.repos.createForAuthenticatedUser({
          name: repoName,
          description: 'Created with FluxTools Copilot Bridge',
          auto_init: true
        });
        repo = response.data;
      } else {
        throw err;
      }
    }

    const defaultBranch = repo.default_branch || 'main';

    // 3. Get the latest commit on the default branch
    const { data: ref } = await octokit.rest.git.getRef({
      owner: username,
      repo: repoName,
      ref: `heads/${defaultBranch}`
    });
    const latestCommitSha = ref.object.sha;
    
    const { data: latestCommit } = await octokit.rest.git.getCommit({
      owner: username,
      repo: repoName,
      commit_sha: latestCommitSha
    });
    const baseTreeSha = latestCommit.tree.sha;

    // 4. Create blobs for each file and build the tree structure
    const tree = [];
    const finalFiles = [];
    let hasIndexHtml = false;

    // Detect if this is a React project
    const isReact = files.some(f => f.name.endsWith('.jsx') || (f.name.endsWith('.js') && (f.content.includes('from "react"') || f.content.includes("from 'react'"))));

    // Determine the entry point
    let entryPoint = 'main.jsx';
    const possibleEntries = ['index.jsx', 'index.js', 'main.jsx', 'main.js', 'App.jsx', 'App.js'];
    for (const entry of possibleEntries) {
      if (files.some(f => (f.name.startsWith('/') ? f.name.slice(1) : f.name) === entry)) {
        entryPoint = entry;
        break;
      }
    }

    // Auto-detect dependencies from code and AI package.json
    let aiDependencies = {};
    let needsSass = false;
    const importRegex = /import\s+(?:.*?\s+from\s+)?['"]([^'"]+)['"]/g;
    
    for (const file of files) {
      let cleanName = file.name.startsWith('/') ? file.name.slice(1) : file.name;
      
      if (cleanName.endsWith('.scss') || cleanName.endsWith('.sass')) {
        needsSass = true;
      }
      
      if (cleanName === 'package.json') {
        try {
          const parsed = JSON.parse(file.content);
          if (parsed.dependencies) aiDependencies = { ...aiDependencies, ...parsed.dependencies };
        } catch(e){}
      }
      
      if (cleanName.endsWith('.js') || cleanName.endsWith('.jsx')) {
        let match;
        while ((match = importRegex.exec(file.content)) !== null) {
          const pkgName = match[1];
          if (!pkgName.startsWith('.') && !pkgName.startsWith('/')) {
            const isScoped = pkgName.startsWith('@');
            const parts = pkgName.split('/');
            const basePkgName = isScoped && parts.length > 1 ? `${parts[0]}/${parts[1]}` : parts[0];
            
            if (!aiDependencies[basePkgName]) {
              aiDependencies[basePkgName] = 'latest'; // Auto-inject hallucinated dependencies
            }
          }
        }
      }
    }

    for (const file of files) {
      let cleanName = file.name.startsWith('/') ? file.name.slice(1) : file.name;
      
      if (isReact) {
        // Skip AI generated package/config files to force clean Vite setup
        if (cleanName === 'package.json' || cleanName === 'vite.config.js') continue;
        
        if (cleanName === 'index.html') {
          hasIndexHtml = true;
          // Rewrite script src to point to /src/ and ensure type="module" for Vite
          let updatedHtml = file.content.replace(/src=["']\/?(index\.js|index\.jsx|main\.js|main\.jsx|App\.js|App\.jsx)["']/g, 'src="/src/$1"');
          updatedHtml = updatedHtml.replace(/<script(?!\s+type=["']module["'])/g, '<script type="module"');
          finalFiles.push({ name: cleanName, content: updatedHtml });
        } else if (cleanName.endsWith('.html') || cleanName.endsWith('.json') || cleanName.endsWith('.md') || cleanName.endsWith('.txt')) {
          finalFiles.push({ name: cleanName, content: file.content });
        } else {
          // Move source code into src/
          finalFiles.push({ name: `src/${cleanName}`, content: file.content });
        }
      } else {
        finalFiles.push({ name: cleanName, content: file.content });
      }
    }

    if (isReact) {
      finalFiles.push({
        name: 'package.json',
        content: JSON.stringify({
          name: repoName,
          private: true,
          version: '1.0.0',
          type: 'module',
          scripts: { dev: 'vite', build: 'vite build', preview: 'vite preview' },
          dependencies: { ...aiDependencies, react: '^18.2.0', 'react-dom': '^18.2.0', 'lucide-react': '^0.350.0' },
          devDependencies: { 
            '@vitejs/plugin-react': '^4.2.1', 
            vite: '^5.1.6',
            ...(needsSass ? { sass: '^1.72.0' } : {})
          }
        }, null, 2)
      });
      finalFiles.push({
        name: 'vite.config.js',
        content: `import { defineConfig } from 'vite';\nimport react from '@vitejs/plugin-react';\n\nexport default defineConfig({ plugins: [react()] });`
      });
      if (!hasIndexHtml) {
        finalFiles.push({
          name: 'index.html',
          content: `<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8" />\n  <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n  <title>${repoName}</title>\n</head>\n<body style="background:#0f172a; color:#f8fafc; font-family:sans-serif;">\n  <div id="root"></div>\n  <script type="module" src="/src/${entryPoint}"></script>\n</body>\n</html>`
        });
      }
    }

    for (const file of finalFiles) {
      const { data: blob } = await octokit.rest.git.createBlob({
        owner: username,
        repo: repoName,
        content: file.content,
        encoding: 'utf-8'
      });
      
      tree.push({
        path: file.name,
        mode: '100644', // File
        type: 'blob',
        sha: blob.sha
      });
    }

    // 5. Create a new tree
    const { data: newTree } = await octokit.rest.git.createTree({
      owner: username,
      repo: repoName,
      base_tree: baseTreeSha,
      tree: tree
    });

    // 6. Create a new commit
    const { data: newCommit } = await octokit.rest.git.createCommit({
      owner: username,
      repo: repoName,
      message: 'Initial commit from FluxTools Copilot',
      tree: newTree.sha,
      parents: [latestCommitSha]
    });

    // 7. Update the reference (push)
    await octokit.rest.git.updateRef({
      owner: username,
      repo: repoName,
      ref: `heads/${defaultBranch}`,
      sha: newCommit.sha
    });

    // 8. Fetch REAL Vercel URL from past GitHub Deployments if it's an update
    let predictedUrl = `https://${repoName}.vercel.app`;
    if (isUpdate) {
      try {
        const { data: deployments } = await octokit.rest.repos.listDeployments({
          owner: username,
          repo: repoName,
          per_page: 5
        });
        
        if (deployments && deployments.length > 0) {
          for (const deployment of deployments) {
            const { data: statuses } = await octokit.rest.repos.listDeploymentStatuses({
              owner: username,
              repo: repoName,
              deployment_id: deployment.id
            });
            const successStatus = statuses.find(s => s.state === 'success' && s.environment_url);
            if (successStatus) {
              predictedUrl = successStatus.environment_url;
              break;
            }
          }
        }
      } catch (err) {
        console.log('Failed to fetch real Vercel URL:', err.message);
      }
    }

    res.json({ 
      success: true, 
      repoUrl: repo.html_url,
      vercelDeployUrl: `https://vercel.com/new`,
      isUpdate: isUpdate,
      predictedUrl: predictedUrl
    });

  } catch (error) {
    console.error('GitHub Push Error:', error);
    res.status(500).json({ error: error.message });
  }
});

const PORT = 5000;
app.listen(PORT, () => {
  console.log(`Panchanga API running on port ${PORT}`);
});
