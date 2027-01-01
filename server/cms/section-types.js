// Each section type describes its fields once. The admin builds its form from this; the site renders views/sections/<type>.ejs.
// Field kinds: text, textarea, rich, number, select, bool, media, rows, link
const tone = { key: 'tone', label: 'Background', kind: 'select', options: [['ebony', 'Ebony'], ['ivory', 'Ivory'], ['gold', 'Gold'], ['white', 'White']] };
const heading = { key: 'heading', label: 'Heading', kind: 'text' }; const intro = { key: 'intro', label: 'Intro', kind: 'textarea' };
const cta = (n = '', label = 'Button') => [{ key: `cta${n}_label`, label: `${label} text`, kind: 'text' }, { key: `cta${n}_url`, label: `${label} link`, kind: 'text' }];
const limit = { key: 'limit', label: 'How many to show', kind: 'number' };
const base = [tone, heading, intro];
module.exports = {
  'hero-console': { label: 'Mixing desk hero', fields: [heading, intro, ...cta('', 'Main button'), ...cta('2', 'Second button'), { key: 'prompt', label: 'Hint over the desk', kind: 'text' }] },
  'hero-piano': { label: 'Piano hero', fields: [heading, intro, ...cta('', 'Main button'), ...cta('2', 'Second button'), { key: 'prompt', label: 'Piano prompt', kind: 'text' }] },
  'page-header': { label: 'Page header', fields: [tone, heading, intro, { key: 'image_media', label: 'Image (1600 x 1200 recommended)', kind: 'media', accept: 'image' }, ...cta()] },
  statement: { label: 'Large statement', fields: [tone, { key: 'text', label: 'Statement', kind: 'textarea' }, { key: 'body', label: 'Supporting text', kind: 'rich' }, ...cta()] },
  compare: { label: 'Hear the Difference player', fields: [...base, { key: 'demo', label: 'Demo (blank shows all)', kind: 'text', help: 'Web address name of one demo, for example "harmattan-lights"' }] },
  'service-keys': { label: 'Services as desk channels', fields: [...base, { key: 'keys', label: 'Channels (eight works best)', kind: 'rows', fields: [{ key: 'label', label: 'Name', kind: 'text' }, { key: 'text', label: 'Short line', kind: 'text' }, { key: 'url', label: 'Link', kind: 'text' }] }] },
  'service-list': { label: 'All services, grouped', fields: base },
  'service-finder': { label: 'Service finder questions', fields: base },
  steps: { label: 'Steps', fields: [...base, { key: 'items', label: 'Steps', kind: 'rows', fields: [{ key: 'title', label: 'Title', kind: 'text' }, { key: 'body', label: 'Text', kind: 'textarea' }] }, ...cta()] },
  feature: { label: 'Text with image', fields: [...base, { key: 'body', label: 'Text', kind: 'rich' }, { key: 'image_media', label: 'Image (1400 x 1000 recommended)', kind: 'media', accept: 'image' }, { key: 'flip', label: 'Image on the left', kind: 'bool' }, ...cta()] },
  richtext: { label: 'Text', fields: [tone, heading, { key: 'body', label: 'Text', kind: 'rich' }] },
  details: { label: 'Facts list', fields: [...base, { key: 'items', label: 'Facts', kind: 'rows', fields: [{ key: 'title', label: 'Name', kind: 'text' }, { key: 'body', label: 'Detail', kind: 'textarea' }] }] },
  accordion: { label: 'Accordion', fields: [...base, { key: 'items', label: 'Panels', kind: 'rows', fields: [{ key: 'title', label: 'Title', kind: 'text' }, { key: 'body', label: 'Text', kind: 'rich' }] }] },
  'work-grid': { label: 'Work', fields: [...base, limit, { key: 'filters', label: 'Show filters', kind: 'bool' }] },
  picks: { label: 'Workshops and store picks', fields: base },
  articles: { label: 'Latest articles', fields: [...base, limit, { key: 'filters', label: 'Show search and filters', kind: 'bool' }] },
  'workshop-list': { label: 'Workshops', fields: base },
  'product-grid': { label: 'Store products', fields: [...base, limit, { key: 'filters', label: 'Show categories', kind: 'bool' }] },
  consultations: { label: 'Bookable consultations', fields: [...base, { key: 'services', label: 'Service names in web address form, separated by commas', kind: 'text' }] },
  rates: { label: 'Rates and estimator', fields: base },
  packages: { label: 'Packages and add-ons', fields: base },
  'book-options': { label: 'Ways to book', fields: [...base, { key: 'items', label: 'Options', kind: 'rows', fields: [{ key: 'title', label: 'Title', kind: 'text' }, { key: 'body', label: 'Text', kind: 'textarea' }, { key: 'label', label: 'Button', kind: 'text' }, { key: 'url', label: 'Link', kind: 'text' }] }] },
  faq: { label: 'Questions and answers', fields: [...base, { key: 'category', label: 'Category (blank shows all)', kind: 'text' }, limit] },
  equipment: { label: 'Equipment list', fields: base },
  gallery: { label: 'Studio gallery', fields: base },
  team: { label: 'Team', fields: base },
  testimonials: { label: 'Testimonials', fields: base },
  awards: { label: 'Awards', fields: base },
  press: { label: 'Press', fields: base },
  contact: { label: 'Contact details and form', fields: base },
  map: { label: 'Map', fields: base },
  embed: { label: 'Streaming or video embed', fields: [...base, { key: 'url', label: 'Link from Spotify, Apple Music, SoundCloud, YouTube, Vimeo, Audiomack or Bandcamp', kind: 'text' }, { key: 'title', label: 'Title for screen readers', kind: 'text' }] },
  newsletter: { label: 'Newsletter signup', fields: base },
  interactive: { label: 'Interactive feature', fields: [...base, { key: 'feature', label: 'Feature', kind: 'select', options: [['playroom', 'Playroom'], ['mixroom', 'Mix Room'], ['room', 'Immersive Room']] }] },
  cta: { label: 'Closing call to action', fields: [tone, heading, intro, ...cta('', 'Main button'), ...cta('2', 'Second button')] },
};
