// Aggiorna dinamicamente l'icona "Aggiungi a Home" in base alla pagina.
// Safari legge il DOM nel momento in cui l'utente preme "Aggiungi a Home",
// quindi la vista giocatore usa il logo rosso e la vista admin quello bianco.
export function setHomeIcon(href) {
  const setLink = (rel) => {
    let link = document.querySelector(`link[rel="${rel}"]`);
    if (!link) {
      link = document.createElement("link");
      link.rel = rel;
      document.head.appendChild(link);
    }
    link.href = href;
  };
  setLink("apple-touch-icon");
  setLink("icon");
}
