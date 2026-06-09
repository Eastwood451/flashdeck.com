const namesToTest = [
    "Pierre Bourdieu",
    "John Hattie",
    "Gert Biesta", "Gert J. J. Biesta",
    "Ralph Tyler", "Ralph W. Tyler", "Franklin Bobbitt",
    "Hilde Hiim", "Else Hippe",
    "Frode Boye Andersen", "Hallvard Håstein",
    "Jean-Jacques Rousseau",
    "Karl Popper",
    "Charles Sanders Peirce", "Charles S. Peirce",
    "Benjamin Bloom", "Benjamin S. Bloom",
    "John Biggs", "John B. Biggs", "Kevin Collis",
    "Peter Dahler-Larsen",
    "Rasmus Alenkær",
    "Tom Andersen",
    "Donald Schön", "Michael Polanyi",
    "Alexander von Oettingen",
    "Lars Emmerik Damgaard Knudsen",
    "Hannu Savolainen",
    "John Dewey",
    "Jerome Bruner"
];

const langs = ['en', 'da', 'no', 'sv', 'de', 'nl', 'fi', 'fr'];

async function checkWiki(name) {
    for (let lang of langs) {
        try {
            let res = await fetch(`https://${lang}.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(name)}&prop=pageimages&format=json&pithumbsize=600&origin=*`);
            let data = await res.json();
            let pages = data.query?.pages || {};
            let pageId = Object.keys(pages)[0];
            if (pageId !== "-1" && pages[pageId].thumbnail) {
                return `${lang.toUpperCase()}: ${pages[pageId].thumbnail.source}`;
            }
        } catch (e) { }
    }
    return "Not found";
}

async function run() {
    for (let name of namesToTest) {
        let res = await checkWiki(name);
        console.log(`${name} -> ${res}`);
    }
}

run();
