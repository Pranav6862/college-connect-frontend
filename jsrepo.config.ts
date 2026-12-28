import { defineConfig } from 'jsrepo';

export default defineConfig({
    // configure where stuff comes from here
    registries: {
        '@react-bits': 'https://reactbits.dev/r/{name}.json',
    },
    // configure where stuff goes here
    paths: {
        '@react-bits': 'src/components/react-bits',
    },
});
