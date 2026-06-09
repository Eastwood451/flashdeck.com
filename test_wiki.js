const namesToTest = [
    "Pierre Bourdieu",
    "John Hattie",
    "Gert Biesta",
    "Ralph Tyler (og Bobbitt)", "Ralph W. Tyler", "Franklin Bobbitt",
    "Hilde Hiim & Else Hippe", "Hilde Hiim", "Else Hippe",
    "Frode Boye Andersen & Hallvard Håstein", "Hallvard Håstein", "Frode Boye Andersen",
    "Jean-Jacques Rousseau",
    "Karl Popper",
    "Charles Sanders Peirce",
    "Benjamin Bloom",
    "John Biggs", "Kevin Collis", "John B. Biggs",
    "Peter Dahler-Larsen",
    "Rasmus Alenkær",
    "Tom Andersen",
    "Donald Schön & Michael Polanyi", "Donald Schön", "Michael Polanyi", "Donald A. Schön",
    "Alexander von Oettingen",
    "Lars Emmerik Damgaard Knudsen",
    "Savolainen m.fl.", "Hannu Savolainen",
    "John Dewey",
    "Jerome Bruner"
];

async function checkWiki(name) {
    try {
        let resDa = await fetch(`https://da.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(name)}&prop=pageimages&format=json&pithumbsize=600&origin=*`);
        let dataDa = await resDa.json();
        let pagesDa = dataDa.query?.pages || {};
        let pageIdDa = Object.keys(pagesDa)[0];
        if (pageIdDa !== "-1" && pagesDa[pageIdDa].thumbnail) {
            return `DA: ${pagesDa[pageIdDa].thumbnail.source}`;
        }
    } catch (e) { }

    try {
        let resEn = await fetch(`https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(name)}&prop=pageimages&format=json&pithumbsize=600&origin=*`);
        let dataEn = await resEn.json();
        let pagesEn = dataEn.query?.pages || {};
        let pageIdEn = Object.keys(pagesEn)[0];
        if (pageIdEn !== "-1" && pagesEn[pageIdEn].thumbnail) {
            return `EN: ${pagesEn[pageIdEn].thumbnail.source}`;
        }
    } catch (e) { }

    return "Not found";
}

async function run() {
    for (let name of namesToTest) {
        let res = await checkWiki(name);
        console.log(`${name} -> ${res}`);
    }
}

run();
