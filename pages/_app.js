import Head from 'next/head';
import '../styles/globals.css';
import 'prompt-area/styles.css';

export default function App({ Component, pageProps }) {
  return <>
    <Head>
      <link rel="icon" href="/favicon.ico" sizes="any" />
      <title>PakRights</title>
    </Head>
    <Component {...pageProps} />
  </>;
}
