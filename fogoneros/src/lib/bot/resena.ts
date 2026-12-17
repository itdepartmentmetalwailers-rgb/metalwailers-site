// Perfil de Google de Fogoneros MW (Av. Perón 4187, Benavídez). El place id sale del id de Maps
// 0x95bca39185929157:0x8d531faf41445cf4, verificado el 17/12 abriendo
// google.com/maps/place/?q=place_id:<este id>. null apaga el pedido de reseña sin tocar el resto.
export const PLACE_ID_GOOGLE: string | null = 'ChIJV5GShZGjvJUR9FxEQa8fU40';

export const linkDeResena = (placeId: string) => `https://search.google.com/local/writereview?placeid=${placeId}`;

// Sin el nombre a propósito: el de WhatsApp a veces es un negocio (17/12 salió "Gracias por
// elegirnos, Gestoria!") y en un agradecimiento un nombre mal puesto pesa más que ninguno.
export function textoDeResena(compro: boolean, link: string): string {
  return compro
    ? `Gracias por elegirnos! Cuando lo estrenes, nos ayudás un montón si nos dejás tu opinión en Google: ${link}`
    : `Gracias por escribirnos! Si te gustó cómo te atendimos, nos ayudás un montón dejándonos tu opinión en Google: ${link}`;
}
