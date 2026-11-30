// Compatibilidad con enlaces antiguos: todos los roles ingresan por la misma pantalla.
export const getServerSideProps = async () => ({
  redirect: { destination: '/ingresar', permanent: false },
});
export default function LegacyLogin() {
  return null;
}
