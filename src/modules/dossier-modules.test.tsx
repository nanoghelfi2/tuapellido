import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BooksModule } from "@/modules/books/main/BooksModule";
import { PeopleModule } from "@/modules/people/main/PeopleModule";
import { ScienceModule } from "@/modules/science/main/ScienceModule";
import { SpeciesModule } from "@/modules/species/main/SpeciesModule";
import { TvModule } from "@/modules/tv/main/TvModule";

describe("Renderizado condicional de módulos editoriales", () => {
  it("no renderizan nada cuando sus colecciones están vacías", () => {
    expect(render(<PeopleModule people={[]} />).container).toBeEmptyDOMElement();
    expect(
      render(
        <ScienceModule
          science={{ totalCitations: 0, topJournals: [], papers: [] }}
        />
      ).container
    ).toBeEmptyDOMElement();
    expect(render(<SpeciesModule species={[]} />).container).toBeEmptyDOMElement();
    expect(render(<BooksModule books={[]} />).container).toBeEmptyDOMElement();
    expect(
      render(<TvModule tv={{ shows: [], people: [] }} />).container
    ).toBeEmptyDOMElement();
  });

  it("renderizan enlaces externos funcionales cuando tienen datos", () => {
    render(
      <>
        <PeopleModule
          people={[
            {
              id: "Q1",
              name: "Jorge Luis Borges",
              description: "Escritor argentino",
              type: "person",
              sitelinks: 120,
              imageUrl: null,
              coords: null,
              url: "https://www.wikidata.org/wiki/Q1",
            },
          ]}
        />
        <ScienceModule
          science={{
            totalCitations: 500,
            topJournals: ["Nature"],
            papers: [
              {
                doi: "10.1000/test",
                title: "Paper de prueba",
                author: "Ghelfi",
                year: 2024,
                journal: "Nature",
                citations: 500,
                url: "https://doi.org/10.1000/test",
              },
            ],
          }}
        />
        <SpeciesModule
          species={[
            {
              key: 99,
              scientificName: "Carabus borgesi",
              kingdomLabel: "Animal",
              taxonomy: "Insecta",
              url: "https://www.gbif.org/species/99",
            },
          ]}
        />
      </>
    );

    const links = screen.getAllByRole("link");
    expect(links.map((l) => l.getAttribute("href"))).toEqual([
      "https://www.wikidata.org/wiki/Q1",
      "https://doi.org/10.1000/test",
      "https://www.gbif.org/species/99",
    ]);
  });
});
