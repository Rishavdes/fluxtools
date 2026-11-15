const claudeSkills = require('./src/data/claudeSkills.json');

const normalizeCategory = (cat) => {
  if (cat.includes('engineer')) return 'engineering';
  if (cat.includes('market')) return 'marketing';
  if (cat.includes('business') || cat.includes('commercial')) return 'business';
  if (cat.includes('research')) return 'research';
  if (cat.includes('c-level')) return 'executive';
  if (cat.includes('compliance') || cat.includes('ra-qm')) return 'compliance';
  if (cat.includes('product')) return 'product';
  return cat.replace(/-skill|-team|-ops|-os/g, '');
};

const customSkills = [];
const allSkills = [...claudeSkills, ...customSkills];
const normalizedSkills = allSkills.map(s => ({
  ...s,
  displayCategory: normalizeCategory(s.category || 'custom')
}));

const searchQuery = '';
const selectedCategory = 'agentpedia';
const selectedSubCategory = 'all';

const filteredSkills = normalizedSkills.filter(skill => {
  const sName = skill.name || '';
  const sDesc = skill.description || '';
  const q = searchQuery ? searchQuery.toLowerCase() : '';
  
  const matchesSearch = sName.toLowerCase().includes(q) || sDesc.toLowerCase().includes(q);
  const matchesCategory = selectedCategory === 'all' || skill.displayCategory === selectedCategory;
  
  let matchesSubCategory = true;
  if (selectedCategory === 'agentpedia' && selectedSubCategory !== 'all') {
    matchesSubCategory = Array.isArray(skill.tags) && skill.tags.includes(selectedSubCategory);
  }
  
  return matchesSearch && matchesCategory && matchesSubCategory;
});

const executiveInFiltered = filteredSkills.filter(s => s.displayCategory === 'executive');
console.log('Total normalized skills:', normalizedSkills.length);
console.log('Total filtered skills:', filteredSkills.length);
console.log('Executive skills in filtered:', executiveInFiltered.length);
if (executiveInFiltered.length > 0) {
    console.log('Sample executive skill:', executiveInFiltered[0].name);
}
