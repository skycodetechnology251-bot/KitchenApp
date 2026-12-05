# server-vendor branch

Holds only the backend's `composer.json` (the list of PHP packages, no application code).
A GitHub Action downloads those packages and publishes `laravel-vendor.zip` as a release,
which is bundled into the all-in-one Daily Table server package.
