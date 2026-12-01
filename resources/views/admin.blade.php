<!DOCTYPE html>
<html lang="th">
<head>
    <meta charset="UTF-8" />
    <meta http-equiv="X-UA-Compatible" content="IE=edge" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <link rel="apple-touch-icon" sizes="76x76" href="/images/favicon.png" />
    <link rel="icon" type="image/png" href="/images/favicon.png" />

    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>Smart Care Admin</title>
    <link href="https://fonts.googleapis.com/css?family=Open+Sans:300,400,600,700" rel="stylesheet">

    @routes
    @viteReactRefresh
    @vite(['resources/css/app.css', 'resources/js/admin/app.jsx'])

    @inertiaHead
</head>
<body>
    @inertia
</body>
</html>