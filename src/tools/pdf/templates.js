export const TEMPLATES = {
  blank: { 
    name: '📄 Blank', 
    html: `<h1>Hello World</h1>
<p>This is a PDF generated from HTML.</p>
<ul>
  <li>Item 1</li>
  <li>Item 2</li>
  <li>Item 3</li>
</ul>`, 
    css: `body { 
  font-family: Arial, sans-serif; 
  padding: 40px; 
}
h1 { 
  color: var(--primary-color, #333); 
}
li { 
  margin: 4px 0; 
}` 
  },
  invoice: { 
    name: '🧾 Invoice', 
    html: `<div class="header-row">
  <div>
    <h1>INVOICE</h1>
    <p class="invoice-meta">#INV-2026-001</p>
  </div>
  <div class="company-details">
    <h3>Your Company</h3>
    <p>123 Business St<br>City, State 12345<br>email@company.com</p>
  </div>
</div>

<div class="billing-row">
  <div>
    <h4>Bill To:</h4>
    <p><strong>Client Name</strong><br>456 Client Ave<br>City, State 67890</p>
  </div>
  <div class="date-details">
    <p><strong>Date:</strong> May 28, 2026<br><strong>Due:</strong> June 28, 2026</p>
  </div>
</div>

<table>
  <thead>
    <tr>
      <th>Description</th>
      <th>Qty</th>
      <th>Price</th>
      <th>Total</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Web Design Service</td>
      <td>1</td>
      <td>$2,500</td>
      <td>$2,500</td>
    </tr>
    <tr>
      <td>SEO Optimization</td>
      <td>1</td>
      <td>$800</td>
      <td>$800</td>
    </tr>
    <tr>
      <td>Monthly Hosting</td>
      <td>12</td>
      <td>$25</td>
      <td>$300</td>
    </tr>
  </tbody>
  <tfoot>
    <tr>
      <td colspan="3" class="text-right">Subtotal</td>
      <td>$3,600</td>
    </tr>
    <tr>
      <td colspan="3" class="text-right">Tax (10%)</td>
      <td>$360</td>
    </tr>
    <tr class="total-row">
      <td colspan="3" class="text-right">Total Due</td>
      <td class="total-price"><strong>$3,960</strong></td>
    </tr>
  </tfoot>
</table>

<p class="footer-note">Thank you for your business! Payment is due within 30 days.</p>`, 
    css: `body {
  font-family: var(--font-family, 'Segoe UI', Arial, sans-serif);
  padding: 40px;
  color: var(--text-color, #333);
  background: var(--bg-color, #ffffff);
}
h1 {
  margin: 0;
  color: var(--primary-color, #6c5ce7);
}
h3, h4 { margin: 0; }
.header-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 40px;
}
.invoice-meta { color: #888; margin: 4px 0; }
.company-details { text-align: right; }
.company-details p { color: #666; margin: 4px 0; font-size: 13px; }
.billing-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
  margin-bottom: 30px;
}
.billing-row h4 { color: #666; margin: 0 0 4px; }
.billing-row p { margin: 0; }
.date-details { text-align: right; }
table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 10px;
}
th, td {
  border: 1px solid #ddd;
  padding: 10px 14px;
  text-align: left;
}
th {
  background: #f8f9fa;
  font-weight: 600;
  color: #555;
}
tfoot td { border-top: 2px solid var(--primary-color, #6c5ce7); }
.text-right { text-align: right; font-weight: bold; }
.total-row {
  background: var(--primary-color, #6c5ce7);
  color: #fff;
}
.total-price { font-size: 1.2em; }
.footer-note {
  margin-top: 30px;
  font-size: 12px;
  color: #888;
}` 
  },
  resume: { 
    name: '💼 Resume', 
    html: `<div class="resume-container">
  <div class="sidebar">
    <h1>John Doe</h1>
    <p class="role">Full-Stack Developer</p>
    <hr>
    
    <h3>Contact</h3>
    <p class="contact-info">
      📧 john@example.com<br>
      📱 +1 (555) 123-4567<br>
      🌐 johndoe.dev<br>
      📍 New York, USA
    </p>
    
    <h3>Skills</h3>
    <p class="skills">
      React · Node.js · Python<br>
      TypeScript · PostgreSQL<br>
      Docker · AWS · Git
    </p>
  </div>
  
  <div class="main-content">
    <h2>Experience</h2>
    
    <div class="job">
      <h3>Senior Developer — TechCorp</h3>
      <p class="date">2023 – Present</p>
      <ul>
        <li>Led team of 5 engineers building microservices</li>
        <li>Reduced API latency by 40%</li>
      </ul>
    </div>
    
    <div class="job">
      <h3>Developer — StartupXYZ</h3>
      <p class="date">2020 – 2023</p>
      <ul>
        <li>Built React dashboard serving 10K+ users</li>
        <li>Implemented CI/CD pipeline</li>
      </ul>
    </div>
    
    <h2>Education</h2>
    <div class="education">
      <h3>B.S. Computer Science</h3>
      <p class="date">MIT — 2020</p>
    </div>
  </div>
</div>`, 
    css: `body {
  font-family: var(--font-family, 'Segoe UI', Arial, sans-serif);
  padding: 20px;
  color: var(--text-color, #333);
  background: var(--bg-color, #ffffff);
}
.resume-container {
  display: flex;
  gap: 30px;
}
.sidebar {
  flex: 1;
  min-width: 200px;
  background: #1a1a2e;
  color: #fff;
  padding: 30px;
  border-radius: 8px;
}
.sidebar h1 {
  margin: 0;
  font-size: 1.8rem;
}
.role {
  color: var(--primary-color, #a29bfe);
  margin: 4px 0;
}
hr {
  border-color: #333;
  margin: 20px 0;
}
.sidebar h3 {
  color: var(--primary-color, #a29bfe);
  margin-top: 20px;
}
.contact-info, .skills {
  font-size: 13px;
  line-height: 1.6;
}
.main-content {
  flex: 2;
  padding: 10px 0;
}
.main-content h2 {
  color: #1a1a2e;
  margin-bottom: 8px;
  border-bottom: 3px solid var(--primary-color, #6c5ce7);
  padding-bottom: 6px;
  margin-top: 20px;
}
.main-content h2:first-child { margin-top: 0; }
.job h3, .education h3 {
  margin: 12px 0 2px;
}
.date {
  color: #888;
  margin: 0;
  font-size: 13px;
}
li {
  margin: 4px 0;
  font-size: 14px;
}` 
  },
  certificate: { 
    name: '🏆 Certificate', 
    html: `<div class="cert-container">
  <p class="cert-header">Certificate of</p>
  <h1>Achievement</h1>
  
  <p class="presented-to">This is proudly presented to</p>
  <h2>Recipient Name</h2>
  
  <p class="description">
    For outstanding contribution and exceptional dedication in 
    completing the Advanced Web Development Program with distinction.
  </p>
  
  <div class="signatures">
    <div class="sig-block">
      <div class="line">Date</div>
    </div>
    <div class="sig-block">
      <div class="line">Signature</div>
    </div>
  </div>
</div>`, 
    css: `body {
  font-family: var(--font-family, Georgia, serif);
  padding: 20px;
  background: var(--bg-color, #fffdf7);
  color: var(--text-color, #333);
}
.cert-container {
  text-align: center;
  border: 8px double var(--primary-color, #d4af37);
  padding: 60px 40px;
  min-height: 400px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
}
.cert-header {
  font-size: 14px;
  letter-spacing: 6px;
  color: #888;
  text-transform: uppercase;
  margin: 0;
}
h1 {
  font-size: 3rem;
  color: #1a1a2e;
  margin: 10px 0;
  font-family: Georgia, serif;
}
.presented-to {
  font-size: 16px;
  color: #666;
  margin: 20px 0;
}
h2 {
  font-size: 2.5rem;
  color: var(--primary-color, #6c5ce7);
  font-family: Georgia, serif;
  border-bottom: 2px solid var(--primary-color, #d4af37);
  padding-bottom: 8px;
  margin: 0;
}
.description {
  font-size: 14px;
  color: #666;
  margin: 20px 0 30px;
  max-width: 500px;
  line-height: 1.6;
}
.signatures {
  display: flex;
  justify-content: space-between;
  width: 100%;
  max-width: 500px;
  margin-top: 30px;
}
.sig-block {
  text-align: center;
}
.line {
  border-top: 2px solid #333;
  width: 180px;
  padding-top: 8px;
  font-size: 13px;
}` 
  },
  letter: { 
    name: '✉️ Letter', 
    html: `<div class="letter-container">
  <div class="sender-info">
    <p>
      <strong>Your Company Name</strong><br>
      123 Business St<br>
      City, State 12345<br><br>
      May 28, 2026
    </p>
  </div>
  
  <p>Dear Mr./Ms. Recipient,</p>
  
  <p>I am writing to inform you about our upcoming product launch scheduled for next month. We believe this will be a significant milestone for our partnership.</p>
  
  <p>The new platform includes advanced features that will streamline your workflow and increase productivity by an estimated 35%. Our engineering team has been working diligently to ensure a seamless transition.</p>
  
  <p>We would like to schedule a meeting at your earliest convenience to discuss the implementation timeline and address any concerns you may have.</p>
  
  <p>Please do not hesitate to reach out if you have any questions.</p>
  
  <p class="sign-off">
    Sincerely,<br><br><br>
    <strong>Your Name</strong><br>
    CEO, Your Company
  </p>
</div>`, 
    css: `body {
  font-family: var(--font-family, Georgia, 'Times New Roman', serif);
  padding: 40px;
  color: var(--text-color, #333);
  line-height: 1.8;
  font-size: 15px;
  background: var(--bg-color, #ffffff);
}
.letter-container {
  max-width: 600px;
  margin: 0 auto;
}
.sender-info {
  text-align: right;
  margin-bottom: 40px;
}
p { margin: 12px 0; }
.sign-off { margin-top: 40px; }
strong { color: var(--primary-color, #000); }` 
  },
  report: { 
    name: '📊 Report', 
    html: `<div class="cover">
  <h1>Quarterly Business Report</h1>
  <p class="subtitle">Q3 Financial & Operations Overview</p>
  <div class="meta">
    <p>Prepared by: Strategy Team<br>Date: October 1, 2026</p>
  </div>
</div>

<div style="page-break-before:always"></div>

<h2>Executive Summary</h2>
<p>This quarter saw a 15% increase in revenue across all major product lines. Cost optimization initiatives have successfully reduced operational overhead by 8%, contributing to our highest profit margin this fiscal year.</p>

<h2>Key Metrics</h2>
<table>
  <tr>
    <th>Metric</th>
    <th>Q2 2026</th>
    <th>Q3 2026</th>
    <th>Growth</th>
  </tr>
  <tr>
    <td>Revenue</td>
    <td>$1.2M</td>
    <td>$1.38M</td>
    <td class="pos">+15%</td>
  </tr>
  <tr>
    <td>Active Users</td>
    <td>45,000</td>
    <td>52,000</td>
    <td class="pos">+15.5%</td>
  </tr>
  <tr>
    <td>Churn Rate</td>
    <td>4.2%</td>
    <td>3.8%</td>
    <td class="pos">-0.4%</td>
  </tr>
</table>

<h2>Strategic Outlook</h2>
<p>Moving into Q4, the focus will shift towards expanding our enterprise footprint and launching the highly anticipated V2 platform.</p>`, 
    css: `body {
  font-family: var(--font-family, 'Helvetica Neue', Helvetica, Arial, sans-serif);
  padding: 30px;
  color: var(--text-color, #222);
  line-height: 1.6;
  background: var(--bg-color, #ffffff);
}
.cover {
  height: 900px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  border-left: 8px solid var(--primary-color, #3498db);
  padding-left: 40px;
}
h1 {
  font-size: 3rem;
  color: #2c3e50;
  margin-bottom: 10px;
}
.subtitle {
  font-size: 1.5rem;
  color: #7f8c8d;
  margin-bottom: 50px;
}
.meta {
  margin-top: auto;
  color: #95a5a6;
  font-size: 0.9rem;
}
h2 {
  color: var(--primary-color, #2980b9);
  border-bottom: 2px solid #ecf0f1;
  padding-bottom: 10px;
  margin-top: 40px;
}
table {
  width: 100%;
  border-collapse: collapse;
  margin: 20px 0;
}
th, td {
  border: 1px solid #ddd;
  padding: 12px;
  text-align: left;
}
th {
  background: #f8f9fa;
  color: #333;
}
.pos {
  color: #27ae60;
  font-weight: bold;
}` 
  },
  newsletter: { 
    name: '📰 Newsletter', 
    html: `<div class="header">
  <h1>The Daily Tech</h1>
  <p>Issue #42 | May 2026</p>
</div>

<div class="row">
  <div class="col main-article">
    <img src="https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80" alt="Tech" class="hero-img"/>
    <h2>The Future of AI Assistants</h2>
    <p>Artificial intelligence is rapidly evolving. We are moving from simple command-response systems to proactive agents that can reason, plan, and execute complex workflows autonomously.</p>
    <a href="#" class="btn">Read Full Article</a>
  </div>
  
  <div class="col sidebar">
    <div class="card">
      <h3>Tech Briefs</h3>
      <ul>
        <li><strong>Quantum:</strong> New 1000-qubit processor announced.</li>
        <li><strong>Space:</strong> Mars mission delayed to 2030.</li>
        <li><strong>Green Energy:</strong> Solar efficiency hits 35%.</li>
      </ul>
    </div>
  </div>
</div>`, 
    css: `body {
  font-family: var(--font-family, 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif);
  padding: 20px;
  background: var(--bg-color, #f4f7f6);
  color: var(--text-color, #333);
}
.header {
  background: var(--primary-color, #2c3e50);
  color: #fff;
  padding: 30px;
  text-align: center;
  border-radius: 8px 8px 0 0;
}
.header h1 {
  margin: 0;
  font-size: 2.5rem;
  letter-spacing: 2px;
}
.row {
  display: flex;
  gap: 20px;
  margin-top: 20px;
  background: #fff;
  padding: 20px;
  border-radius: 0 0 8px 8px;
}
.col { flex: 1; }
.main-article { flex: 2; }
.sidebar { flex: 1; }
.hero-img {
  width: 100%;
  border-radius: 8px;
  margin-bottom: 15px;
}
h2, h3 { color: #2c3e50; }
.btn {
  display: inline-block;
  background: var(--primary-color, #3498db);
  color: #fff;
  padding: 10px 20px;
  text-decoration: none;
  border-radius: 4px;
  margin-top: 10px;
}
.card {
  background: #ecf0f1;
  padding: 15px;
  border-radius: 6px;
  border-left: 4px solid var(--primary-color, #e74c3c);
}
ul { padding-left: 20px; }` 
  },
  portfolio: { 
    name: '🎨 Portfolio', 
    html: `<div class="intro">
  <h1>Creative Visionary</h1>
  <p>Digital Art & UI Design Portfolio</p>
</div>

<div class="grid">
  <div class="item project-1"><div class="overlay">Project Alpha</div></div>
  <div class="item project-2"><div class="overlay">Neon Nights</div></div>
  <div class="item project-3"><div class="overlay">Cyber UI</div></div>
  <div class="item project-4"><div class="overlay">Brand Identity</div></div>
  <div class="item project-5"><div class="overlay">App Design</div></div>
</div>`, 
    css: `body {
  font-family: var(--font-family, 'Montserrat', sans-serif);
  padding: 0;
  margin: 0;
  background: var(--bg-color, #111111);
  color: var(--text-color, #ffffff);
}
.intro {
  text-align: center;
  padding: 80px 20px;
}
h1 {
  font-size: 3rem;
  color: var(--primary-color, #f39c12);
  margin: 0;
}
.grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  padding: 10px;
}
.item {
  height: 250px;
  border-radius: 8px;
  position: relative;
  overflow: hidden;
  cursor: pointer;
  background: #333;
}
.project-1 { background: var(--primary-color, #3498db); }
.project-2 { background: #e74c3c; }
.project-3 { background: #9b59b6; }
.project-4 { background: #f1c40f; grid-column: span 2; }
.project-5 { background: #1abc9c; }

.overlay {
  position: absolute;
  bottom: -50px;
  left: 0;
  right: 0;
  background: rgba(0,0,0,0.8);
  color: #fff;
  padding: 15px;
  text-align: center;
  transition: bottom 0.3s;
  font-weight: bold;
}
.item:hover .overlay { bottom: 0; }` 
  },
  menu: {
    name: '🍔 Menu',
    html: `<div class="menu-container">
  <div class="menu-header">
    <h1>The Rustic Fork</h1>
    <p>EST. 2026 • Artisanal Kitchen</p>
  </div>
  
  <div class="menu-section">
    <h2>Starters</h2>
    <div class="menu-item">
      <div class="item-header">
        <span class="item-name">Truffle Fries</span>
        <span class="item-price">$8</span>
      </div>
      <p class="item-desc">Hand-cut fries tossed in parmesan and white truffle oil.</p>
    </div>
    <div class="menu-item">
      <div class="item-header">
        <span class="item-name">Calamari Fritti</span>
        <span class="item-price">$12</span>
      </div>
      <p class="item-desc">Lightly breaded with lemon garlic aioli.</p>
    </div>
  </div>
  
  <div class="menu-section">
    <h2>Mains</h2>
    <div class="menu-item">
      <div class="item-header">
        <span class="item-name">Wagyu Burger</span>
        <span class="item-price">$24</span>
      </div>
      <p class="item-desc">8oz wagyu patty, aged cheddar, brioche bun, house sauce.</p>
    </div>
    <div class="menu-item">
      <div class="item-header">
        <span class="item-name">Pan-Seared Salmon</span>
        <span class="item-price">$28</span>
      </div>
      <p class="item-desc">Wild caught salmon with quinoa pilaf and asparagus.</p>
    </div>
  </div>
</div>`,
    css: `body {
  font-family: var(--font-family, 'Courier New', Courier, monospace);
  padding: 40px;
  background: var(--bg-color, #fdfbf7);
  color: var(--text-color, #2c2c2c);
}
.menu-container {
  max-width: 600px;
  margin: 0 auto;
  border: 2px solid var(--primary-color, #2c2c2c);
  padding: 40px;
}
.menu-header {
  text-align: center;
  border-bottom: 2px dashed #ccc;
  padding-bottom: 20px;
  margin-bottom: 30px;
}
h1 {
  font-size: 2.5rem;
  margin: 0 0 10px;
  color: var(--primary-color, #2c2c2c);
}
.menu-section {
  margin-bottom: 40px;
}
h2 {
  text-align: center;
  text-transform: uppercase;
  letter-spacing: 2px;
  color: var(--primary-color, #b0413e);
}
.menu-item {
  margin-bottom: 20px;
}
.item-header {
  display: flex;
  justify-content: space-between;
  border-bottom: 1px dotted #ccc;
  font-size: 1.2rem;
  font-weight: bold;
}
.item-desc {
  font-size: 0.9rem;
  color: #666;
  margin-top: 5px;
}`
  },
  receipt: {
    name: '🧾 Receipt',
    html: `<div class="receipt">
  <div class="logo">SUPERMART</div>
  <p class="address">123 Grocery Lane<br>City, ST 12345<br>(555) 123-4567</p>
  
  <div class="separator">--------------------------------</div>
  
  <div class="items">
    <div class="row"><span>Organic Milk</span><span>$4.99</span></div>
    <div class="row"><span>Bread (Whole Wheat)</span><span>$3.49</span></div>
    <div class="row"><span>Eggs (1 Dozen)</span><span>$2.99</span></div>
    <div class="row"><span>Bananas</span><span>$1.20</span></div>
    <div class="row"><span>Coffee Beans</span><span>$12.50</span></div>
  </div>
  
  <div class="separator">--------------------------------</div>
  
  <div class="totals">
    <div class="row"><span>Subtotal:</span><span>$25.17</span></div>
    <div class="row"><span>Tax (8%):</span><span>$2.01</span></div>
    <div class="row total"><span>TOTAL:</span><span>$27.18</span></div>
  </div>
  
  <div class="separator">================================</div>
  
  <p class="footer">
    Visa ****1234<br>
    Auth: 098765<br>
    Thanks for shopping with us!
  </p>
</div>`,
    css: `body {
  font-family: var(--font-family, 'Courier New', Courier, monospace);
  padding: 40px;
  background: var(--bg-color, #e0e0e0);
  display: flex;
  justify-content: center;
}
.receipt {
  background: #fff;
  width: 300px;
  padding: 20px;
  box-shadow: 0 4px 10px rgba(0,0,0,0.1);
  color: var(--text-color, #000);
}
.logo {
  font-size: 1.5rem;
  font-weight: bold;
  text-align: center;
  margin-bottom: 10px;
  color: var(--primary-color, #000);
}
.address, .footer {
  text-align: center;
  font-size: 0.8rem;
  margin-bottom: 10px;
}
.separator {
  text-align: center;
  margin: 10px 0;
  letter-spacing: 2px;
}
.row {
  display: flex;
  justify-content: space-between;
  margin-bottom: 5px;
  font-size: 0.9rem;
}
.total {
  font-weight: bold;
  font-size: 1.1rem;
  margin-top: 10px;
}`
  }
};
