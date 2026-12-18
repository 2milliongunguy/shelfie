{
  lib,
  stdenvNoCC,
  bun,
  nodejs,
  rustPlatform,
  pkg-config,
  wrapGAppsHook3,
  copyDesktopItems,
  makeDesktopItem,
  gtk3,
  webkitgtk_4_1,
  libsoup_3,
  librsvg,
  openssl,
  src,
}:

let
  version = (lib.importJSON "${src}/src-tauri/tauri.conf.json").version;

  nodeModules = stdenvNoCC.mkDerivation {
    pname = "shelfie-node-modules";
    inherit version src;

    nativeBuildInputs = [ bun ];
    dontConfigure = true;

    buildPhase = ''
      runHook preBuild
      export HOME=$TMPDIR
      bun install --frozen-lockfile --no-progress
      runHook postBuild
    '';

    installPhase = ''
      runHook preInstall
      cp -r node_modules $out
      runHook postInstall
    '';

    # Fixed-output derivation: needs network access to fetch packages.
    # Update this hash when bun.lock changes; the build reports the new value.
    outputHashMode = "recursive";
    outputHash = "sha256-zpFfO5h5zu7k752E1brQ+d6H4/pf/tyTURR9kPbhErI=";
  };

  frontend = stdenvNoCC.mkDerivation {
    pname = "shelfie-frontend";
    inherit version src;

    # patchShebangs (run in buildPhase) points the `#!/usr/bin/env node` shebangs at this node.
    nativeBuildInputs = [
      bun
      nodejs
    ];
    dontConfigure = true;

    buildPhase = ''
      runHook preBuild
      export HOME=$TMPDIR
      cp -r ${nodeModules} node_modules
      chmod -R u+w node_modules
      patchShebangs node_modules
      bun run build
      runHook postBuild
    '';

    installPhase = ''
      runHook preInstall
      cp -r dist $out
      runHook postInstall
    '';
  };
in
rustPlatform.buildRustPackage {
  pname = "shelfie";
  inherit version src;

  cargoRoot = "src-tauri";
  buildAndTestSubdir = "src-tauri";
  cargoLock.lockFile = "${src}/src-tauri/Cargo.lock";

  # Enables the production asset protocol so the binary serves the bundled frontend.
  buildFeatures = [ "tauri/custom-protocol" ];

  # tauri-build reads the frontend from ../dist, relative to src-tauri.
  postPatch = ''
    cp -r --no-preserve=mode ${frontend} dist
  '';

  nativeBuildInputs = [
    pkg-config
    wrapGAppsHook3
    copyDesktopItems
  ];

  buildInputs = [
    gtk3
    webkitgtk_4_1
    libsoup_3
    librsvg
    openssl
  ];

  desktopItems = [
    (makeDesktopItem {
      name = "shelfie";
      desktopName = "Shelfie";
      comment = "A compact, utilitarian screenshot manager";
      exec = "shelfie";
      icon = "shelfie";
      categories = [
        "Graphics"
        "Utility"
      ];
    })
  ];

  postInstall = ''
    install -Dm644 ${src}/src-tauri/icons/128x128.png \
      $out/share/icons/hicolor/128x128/apps/shelfie.png
  '';

  meta = {
    description = "A compact, utilitarian screenshot manager";
    homepage = "https://github.com/tiagoodevs/shelfie";
    license = lib.licenses.mit;
    mainProgram = "shelfie";
    platforms = lib.platforms.linux;
  };
}
