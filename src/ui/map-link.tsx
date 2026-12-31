import { Outside } from "./outside";

export function MapLink({ lat, lng }: { lat: number; lng: number }) {
  return (
    <Outside
      href={`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`}
    >
      Map
    </Outside>
  );
}
