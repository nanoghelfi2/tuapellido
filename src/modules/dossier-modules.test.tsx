import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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
                titleOriginal: "Paper de prueba",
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
              matchedVariant: "borgesi",
              commonNameOriginal: null,
              commonNameEs: null,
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

  it("muestra 3 papers iniciales en Ciencia y despliega el resto con Ver más", async () => {
    const user = userEvent.setup();
    const papers = Array.from({ length: 5 }, (_, index) => ({
      doi: `10.1000/p-${index + 1}`,
      title: `Paper ${index + 1}`,
      titleOriginal: `Paper ${index + 1}`,
      author: `Autor ${index + 1}`,
      year: 2020 + index,
      journal: "Nature",
      citations: 100 - index * 10,
      url: `https://doi.org/10.1000/p-${index + 1}`,
    }));

    render(
      <ScienceModule
        science={{ totalCitations: 400, topJournals: ["Nature"], papers }}
      />
    );

    expect(screen.getAllByRole("link")).toHaveLength(3);
    const toggleBtn = screen.getByRole("button", { name: /ver más/i });
    expect(toggleBtn).toHaveAttribute("aria-expanded", "false");

    await user.click(toggleBtn);
    expect(screen.getAllByRole("link")).toHaveLength(5);
    expect(toggleBtn).toHaveAttribute("aria-expanded", "true");

    await user.click(toggleBtn);
    expect(screen.getAllByRole("link")).toHaveLength(3);
  });

  it("mantiene un enlace funcional por persona al separar destacadas y compactas", () => {
    render(
      <PeopleModule
        people={[
          {
            id: "Q1",
            name: "Figura Con Foto",
            description: "Desc 1",
            type: "person",
            sitelinks: 50,
            imageUrl: "https://upload.wikimedia.org/p1.jpg",
            coords: null,
            url: "https://es.wikipedia.org/wiki/P1",
          },
          {
            id: "Q2",
            name: "Figura Dos",
            description: "Desc 2",
            type: "person",
            sitelinks: 20,
            imageUrl: null,
            coords: null,
            url: "https://www.wikidata.org/wiki/Q2",
          },
          {
            id: "Q3",
            name: "Figura Tres",
            description: "Desc 3",
            type: "person",
            sitelinks: 10,
            imageUrl: null,
            coords: null,
            url: "https://www.wikidata.org/wiki/Q3",
          },
        ]}
      />
    );

    const links = screen.getAllByRole("link");
    expect(links.map((l) => l.getAttribute("href"))).toEqual([
      "https://es.wikipedia.org/wiki/P1",
      "https://www.wikidata.org/wiki/Q2",
      "https://www.wikidata.org/wiki/Q3",
    ]);
  });

  it("muestra 3 libros iniciales ordenados por tapa/ediciones y despliega el resto con Ver más", async () => {
    const user = userEvent.setup();
    render(
      <BooksModule
        books={[
          {
            key: "/works/1",
            title: "Libro Sin Tapa",
            author: "Autor A",
            year: 2000,
            editions: 10,
            coverUrl: null,
            origin: "openlibrary",
          },
          {
            key: "/works/2",
            title: "Libro Con Tapa Pocas Ediciones",
            author: "Autor B",
            year: 2001,
            editions: 1,
            coverUrl: "https://covers.openlibrary.org/b/id/2-M.jpg",
            origin: "openlibrary",
          },
          {
            key: "/works/3",
            title: "Libro Con Tapa Más Ediciones",
            author: "Autor C",
            year: 1995,
            editions: 25,
            coverUrl: "https://covers.openlibrary.org/b/id/3-M.jpg",
            origin: "openlibrary",
          },
          {
            key: "/works/4",
            title: "Libro Oculto Inicialmente",
            author: "Autor D",
            year: 1980,
            editions: 2,
            coverUrl: null,
            origin: "openlibrary",
          },
        ]}
      />
    );

    const initialHeadings = screen.getAllByRole("heading", { level: 3 });
    expect(initialHeadings.map((h) => h.textContent)).toEqual([
      "Libro Con Tapa Más Ediciones",
      "Libro Con Tapa Pocas Ediciones",
      "Libro Sin Tapa",
      "Libro Oculto Inicialmente",
    ]);

    const hiddenHeading = screen.getByRole("heading", {
      level: 3,
      name: "Libro Oculto Inicialmente",
    });
    expect(hiddenHeading.closest("[data-desktop-collapsed]")).toHaveAttribute(
      "data-desktop-collapsed",
      "true"
    );

    const toggleBtn = screen.getByRole("button", { name: /ver más/i });
    expect(toggleBtn).toHaveAttribute("aria-expanded", "false");

    await user.click(toggleBtn);
    expect(toggleBtn).toHaveAttribute("aria-expanded", "true");
    expect(hiddenHeading.closest("[data-desktop-collapsed]")).toBeNull();

    await user.click(toggleBtn);
    expect(toggleBtn).toHaveAttribute("aria-expanded", "false");
  });
});
