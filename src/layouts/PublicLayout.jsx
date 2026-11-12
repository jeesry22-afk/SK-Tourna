import Header from "./public/Header.jsx";
import Footer from "./public/Footer.jsx";

export default function PublicLayout({ route, mainRef, children }) {
  return (
    <>
      <Header route={route} />
      <main id="main" ref={mainRef} tabIndex="-1">
        {children}
      </main>
      <Footer />
    </>
  );
}
