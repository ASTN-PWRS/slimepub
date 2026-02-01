use Latte\Engine;

$container->set('latte', function () {
    $latte = new Engine;
    $latte->setTempDirectory(__DIR__ . '/../cache/latte');
    $latte->setLoader(new Latte\Loaders\FileLoader(__DIR__ . '/../templates'));
    return $latte;
});
