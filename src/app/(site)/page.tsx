import Home from '@/components/home/Home';
import Resume from '@/components/Resume';

// Structured data so search results can show who this is
const person = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "Agrim Jaimini",
  url: "https://agrimjaimini.com",
  description: "CS and math student at Cornell who likes learning how things work by building them.",
  affiliation: { "@type": "CollegeOrUniversity", name: "Cornell University" },
  sameAs: ["https://github.com/agrimjaimini", "https://linkedin.com/in/agrimjaimini"],
};

export default function Page() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(person) }}
      />
      <Home />
      <Resume />
    </>
  );
}
