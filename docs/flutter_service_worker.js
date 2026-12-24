'use strict';
const MANIFEST = 'flutter-app-manifest';
const TEMP = 'flutter-temp-cache';
const CACHE_NAME = 'flutter-app-cache';

const RESOURCES = {"assets/AssetManifest.bin": "4ca1567b879c3fd5243544d0ebc8ee40",
"assets/AssetManifest.bin.json": "df627c601185f7bfdd7bf735fabb52d0",
"assets/assets/images/balancinadonew.png": "b140f27988b8bef1078bdc6dd5b9c598",
"assets/assets/images/balancinadonew2.png": "775a9ed829b31c1edc6c13ee3a001dbe",
"assets/assets/images/cilindrado.png": "037c8cb465895a2afbd57066714c20e0",
"assets/assets/images/cilindrado2.png": "a38a4ed0a0cda2290fae587912cc0ce3",
"assets/assets/images/curvado.png": "6c083288c05cd86ad7ac1569b8199732",
"assets/assets/images/curvado2.png": "37d5f9e91d2272fbe349f0917030b80c",
"assets/assets/images/curvadonew.png": "28fa8ebe61d195ec53f83a040dc5e626",
"assets/assets/images/dobladoranew.png": "0d79b4d22289acf2f955835cb2cf8c30",
"assets/assets/images/dobladoranew2.png": "cd622ea8038ff1f6bbe08a802b57d49f",
"assets/assets/images/guillotinado.png": "6175672a97b9ada39ca4f0e93aa0de7a",
"assets/assets/images/guillotinado2.png": "e4eb3b997e34892bdbf295428de7f927",
"assets/assets/images/guillotinadonew.png": "c552888c701d018cffb8b6f586aa50e3",
"assets/assets/images/guillotinadonew2.png": "3d07d0b9cc42e82f7366f6d2ab6f747b",
"assets/assets/images/homesoldadura.png": "d6881b288660f129c6c30b38b240da79",
"assets/assets/images/homesoldadura2.png": "e0ee894316162e02678c819f37b7f3bd",
"assets/assets/images/inicio1.png": "1f4e20dd7961f608d157826452e0250a",
"assets/assets/images/inicio2.png": "2afc9ae6d61fdee9aed7a53ac2650011",
"assets/assets/images/inicio3.png": "918fec8f232b85f6113b778b15ea48a6",
"assets/assets/images/inicio4.png": "bf02ec9121846b296c2a289e70f8d49f",
"assets/assets/images/laser.png": "baf453b2133cad0a43deaa71db79722c",
"assets/assets/images/laser2.png": "6ff76dd99b84688f93448c0eb1fdc8ed",
"assets/assets/images/pintura.png": "76489e93cb722e460a282f93e8c5b857",
"assets/assets/images/pintura2.png": "09df7b7378a77bf0bea7f81da93e9fdf",
"assets/assets/images/plasma.png": "5c2027b5cef94667be3cb1827e11aa9d",
"assets/assets/images/plasma2.png": "a1dd733afd191db04c7fe3d6227b1759",
"assets/assets/images/plegado.png": "a1f74ebd6e09588c955c4e1509d0e01f",
"assets/assets/images/plegado2.png": "73e4c2fd9a2e4dee09a31038192e97a3",
"assets/assets/images/plegadonew.jpeg": "69bf9f0ad20be2fb31bc9dd066c5f221",
"assets/assets/images/plegadonew2.jpeg": "1f4b9ef9fd5b8e7e6e09071c5230fd0e",
"assets/assets/images/punzonado.png": "b007502c468973e18396a3e89dd505c3",
"assets/assets/images/punzonado2.png": "c53f7b942eee91bd7dcc176f8b8d15a9",
"assets/assets/images/rolado.png": "22cacce1c8a8157e325e1aae3bb2a2b6",
"assets/assets/images/rolado2.png": "5b11acf40cff16988eabd53b0cb128b1",
"assets/assets/images/roladonew.png": "516318d78136acd421bb573be6754e19",
"assets/assets/images/roladonew2.png": "844c5dc1f429d410c19b703bcf6d2061",
"assets/assets/images/soldadura.png": "42aa533811b1bf1a748c9a8c04b61242",
"assets/assets/images/soldadura2.png": "92f91567ce8638e733f578c6f91d1cfe",
"assets/assets/images/soldadura3.png": "676e4303823451f2b8b095fdea774380",
"assets/assets/logo/header_logo.png": "e904a5a6385e7073970a91f4ff2eb509",
"assets/assets/logo/Logo-Horizontal.png": "edf6849639c8f3778d787f133f583904",
"assets/assets/logo/logo.png": "27ddd9d7607cc11de4b2c988c376ac04",
"assets/assets/logo/logo.svg": "1d88b386f7610dce1dede5403d2f589f",
"assets/assets/logo/logoweb.png": "e8989c15581f53da4e2676e2089065eb",
"assets/assets/logo/logowebbbbb.png": "3687b074a545ecec7f58eae300200d7e",
"assets/assets/logo/logo_metalwailer.svg": "249bcbe375dab50898ea12816136a4c1",
"assets/assets/logo/loguito.svg": "fce3268918222877d2efb787e153f28b",
"assets/assets/logo/loguitoo.png": "ef1a66cb462df00a5178befe5e9e5aea",
"assets/assets/logo/webmw.png": "84d7b43db17cd94680afaead55e6afa1",
"assets/FontManifest.json": "67a28da3784fc091c2f816d615fbf08a",
"assets/fonts/MaterialIcons-Regular.otf": "ced5328d07d84afa862584db6a877646",
"assets/NOTICES": "f1d2442fb8195e785649fe39110cd08a",
"assets/packages/cupertino_icons/assets/CupertinoIcons.ttf": "33b7d9392238c04c131b6ce224e13711",
"assets/packages/font_awesome_flutter/lib/fonts/fa-brands-400.ttf": "a53baa14911df76a48506ba22ea66b91",
"assets/packages/font_awesome_flutter/lib/fonts/fa-regular-400.ttf": "bf21cd8fd775a3c59fd53afdee39e0e6",
"assets/packages/font_awesome_flutter/lib/fonts/fa-solid-900.ttf": "95aa81aff62e03dbedd688740741f730",
"assets/shaders/ink_sparkle.frag": "ecc85a2e95f5e9f53123dcaf8cb9b6ce",
"assets/shaders/stretch_effect.frag": "40d68efbbf360632f614c731219e95f0",
"BingSiteAuth.xml": "44b07b4bbd15a10bf99331dfd2f14109",
"canvaskit/canvaskit.js": "8331fe38e66b3a898c4f37648aaf7ee2",
"canvaskit/canvaskit.js.symbols": "a3c9f77715b642d0437d9c275caba91e",
"canvaskit/canvaskit.wasm": "9b6a7830bf26959b200594729d73538e",
"canvaskit/chromium/canvaskit.js": "a80c765aaa8af8645c9fb1aae53f9abf",
"canvaskit/chromium/canvaskit.js.symbols": "e2d09f0e434bc118bf67dae526737d07",
"canvaskit/chromium/canvaskit.wasm": "a726e3f75a84fcdf495a15817c63a35d",
"canvaskit/skwasm.js": "8060d46e9a4901ca9991edd3a26be4f0",
"canvaskit/skwasm.js.symbols": "3a4aadf4e8141f284bd524976b1d6bdc",
"canvaskit/skwasm.wasm": "7e5f3afdd3b0747a1fd4517cea239898",
"canvaskit/skwasm_heavy.js": "740d43a6b8240ef9e23eed8c48840da4",
"canvaskit/skwasm_heavy.js.symbols": "0755b4fb399918388d71b59ad390b055",
"canvaskit/skwasm_heavy.wasm": "b0be7910760d205ea4e011458df6ee01",
"favicon.png": "627c881554f6c405635db230331948d1",
"flutter.js": "24bc71911b75b5f8135c949e27a2984e",
"flutter_bootstrap.js": "4826e7a0350940305e8376775f9a27b3",
"icons/Icon-192.png": "6980f003476abb4ac31f71a10702b2ab",
"icons/Icon-512.png": "f86d039353342a25a6f27fc31c82043b",
"icons/Icon-maskable-192.png": "6980f003476abb4ac31f71a10702b2ab",
"icons/Icon-maskable-512.png": "f86d039353342a25a6f27fc31c82043b",
"index.html": "85711927293cf9b007cbe5b4be531d96",
"/": "85711927293cf9b007cbe5b4be531d96",
"main.dart.js": "2f533dff1394af10678dbc0c220f8a3c",
"manifest.json": "dd5d65cce38d81b6d4090ecbb5b7aec5",
"robots.txt": "56989cf0ecb6b3427080a46fa9a0741d",
"sitemap.xml": "a6d6afb40a9a23cd70f493bbc2319e10",
"vercel.json": "6411d2fbb5f0e00aaff0ca0ded84e0b6",
"version.json": "882b3d41e910386c30e12f4b095956e6"};
// The application shell files that are downloaded before a service worker can
// start.
const CORE = ["main.dart.js",
"index.html",
"flutter_bootstrap.js",
"assets/AssetManifest.bin.json",
"assets/FontManifest.json"];

// During install, the TEMP cache is populated with the application shell files.
self.addEventListener("install", (event) => {
  self.skipWaiting();
  return event.waitUntil(
    caches.open(TEMP).then((cache) => {
      return cache.addAll(
        CORE.map((value) => new Request(value, {'cache': 'reload'})));
    })
  );
});
// During activate, the cache is populated with the temp files downloaded in
// install. If this service worker is upgrading from one with a saved
// MANIFEST, then use this to retain unchanged resource files.
self.addEventListener("activate", function(event) {
  return event.waitUntil(async function() {
    try {
      var contentCache = await caches.open(CACHE_NAME);
      var tempCache = await caches.open(TEMP);
      var manifestCache = await caches.open(MANIFEST);
      var manifest = await manifestCache.match('manifest');
      // When there is no prior manifest, clear the entire cache.
      if (!manifest) {
        await caches.delete(CACHE_NAME);
        contentCache = await caches.open(CACHE_NAME);
        for (var request of await tempCache.keys()) {
          var response = await tempCache.match(request);
          await contentCache.put(request, response);
        }
        await caches.delete(TEMP);
        // Save the manifest to make future upgrades efficient.
        await manifestCache.put('manifest', new Response(JSON.stringify(RESOURCES)));
        // Claim client to enable caching on first launch
        self.clients.claim();
        return;
      }
      var oldManifest = await manifest.json();
      var origin = self.location.origin;
      for (var request of await contentCache.keys()) {
        var key = request.url.substring(origin.length + 1);
        if (key == "") {
          key = "/";
        }
        // If a resource from the old manifest is not in the new cache, or if
        // the MD5 sum has changed, delete it. Otherwise the resource is left
        // in the cache and can be reused by the new service worker.
        if (!RESOURCES[key] || RESOURCES[key] != oldManifest[key]) {
          await contentCache.delete(request);
        }
      }
      // Populate the cache with the app shell TEMP files, potentially overwriting
      // cache files preserved above.
      for (var request of await tempCache.keys()) {
        var response = await tempCache.match(request);
        await contentCache.put(request, response);
      }
      await caches.delete(TEMP);
      // Save the manifest to make future upgrades efficient.
      await manifestCache.put('manifest', new Response(JSON.stringify(RESOURCES)));
      // Claim client to enable caching on first launch
      self.clients.claim();
      return;
    } catch (err) {
      // On an unhandled exception the state of the cache cannot be guaranteed.
      console.error('Failed to upgrade service worker: ' + err);
      await caches.delete(CACHE_NAME);
      await caches.delete(TEMP);
      await caches.delete(MANIFEST);
    }
  }());
});
// The fetch handler redirects requests for RESOURCE files to the service
// worker cache.
self.addEventListener("fetch", (event) => {
  if (event.request.method !== 'GET') {
    return;
  }
  var origin = self.location.origin;
  var key = event.request.url.substring(origin.length + 1);
  // Redirect URLs to the index.html
  if (key.indexOf('?v=') != -1) {
    key = key.split('?v=')[0];
  }
  if (event.request.url == origin || event.request.url.startsWith(origin + '/#') || key == '') {
    key = '/';
  }
  // If the URL is not the RESOURCE list then return to signal that the
  // browser should take over.
  if (!RESOURCES[key]) {
    return;
  }
  // If the URL is the index.html, perform an online-first request.
  if (key == '/') {
    return onlineFirst(event);
  }
  event.respondWith(caches.open(CACHE_NAME)
    .then((cache) =>  {
      return cache.match(event.request).then((response) => {
        // Either respond with the cached resource, or perform a fetch and
        // lazily populate the cache only if the resource was successfully fetched.
        return response || fetch(event.request).then((response) => {
          if (response && Boolean(response.ok)) {
            cache.put(event.request, response.clone());
          }
          return response;
        });
      })
    })
  );
});
self.addEventListener('message', (event) => {
  // SkipWaiting can be used to immediately activate a waiting service worker.
  // This will also require a page refresh triggered by the main worker.
  if (event.data === 'skipWaiting') {
    self.skipWaiting();
    return;
  }
  if (event.data === 'downloadOffline') {
    downloadOffline();
    return;
  }
});
// Download offline will check the RESOURCES for all files not in the cache
// and populate them.
async function downloadOffline() {
  var resources = [];
  var contentCache = await caches.open(CACHE_NAME);
  var currentContent = {};
  for (var request of await contentCache.keys()) {
    var key = request.url.substring(origin.length + 1);
    if (key == "") {
      key = "/";
    }
    currentContent[key] = true;
  }
  for (var resourceKey of Object.keys(RESOURCES)) {
    if (!currentContent[resourceKey]) {
      resources.push(resourceKey);
    }
  }
  return contentCache.addAll(resources);
}
// Attempt to download the resource online before falling back to
// the offline cache.
function onlineFirst(event) {
  return event.respondWith(
    fetch(event.request).then((response) => {
      return caches.open(CACHE_NAME).then((cache) => {
        cache.put(event.request, response.clone());
        return response;
      });
    }).catch((error) => {
      return caches.open(CACHE_NAME).then((cache) => {
        return cache.match(event.request).then((response) => {
          if (response != null) {
            return response;
          }
          throw error;
        });
      });
    })
  );
}
