import ComingSoonList from './ComingSoonList';

const aboutItems = [
  { label: 'Version', value: 'v0.1.0' },
];

export default function AboutTab() {
  return <ComingSoonList items={aboutItems} />;
}
