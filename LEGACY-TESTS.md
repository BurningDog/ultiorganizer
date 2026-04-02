# Testing

## Setup: Composer + PHPUnit

The first step is adding Composer, which the project currently lacks entirely.

```bash
# In the repo root
curl -sS https://getcomposer.org/installer | php
php composer.phar init --no-interaction
php composer.phar require --dev phpunit/phpunit:^11
```

Then create `phpunit.xml` in the repo root:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<phpunit xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:noNamespaceSchemaLocation="vendor/phpunit/phpunit/phpunit.xsd"
         bootstrap="tests/bootstrap.php"
         colors="true">
    <testsuites>
        <testsuite name="Unit">
            <directory>tests/Unit</directory>
        </testsuite>
        <testsuite name="Integration">
            <directory>tests/Integration</directory>
        </testsuite>
    </testsuites>
</phpunit>
```

## The Bootstrap Problem

This is the trickiest part. `lib/database.php` is not a clean include — when loaded it immediately walks up the directory tree looking for `conf/config.inc.php`, opens a DB connection, and runs `CheckDB()`. The functions also use `global $mysqlconnectionref` throughout.

The bootstrap file needs to handle this:

**`tests/bootstrap.php`:**

```php
<?php

// Set include_prefix so lib/ files resolve correctly from tests/
$include_prefix = __DIR__ . '/../';

// Stub out gettext _() since tests won't have locale loaded
if (!function_exists('_')) {
    function _(string $s): string { return $s; }
}
if (!function_exists('U_')) {
    function U_(string $s): string { return htmlspecialchars($s, ENT_QUOTES, 'UTF-8'); }
}

// Load pure utility functions without touching the database layer
require_once $include_prefix . 'lib/HSVClass.php';
require_once $include_prefix . 'lib/comment.functions.php';
require_once $include_prefix . 'lib/common.functions.php';
require_once $include_prefix . 'lib/user.functions.php';    // password functions
require_once $include_prefix . 'lib/api.functions.php';     // ApiHashToken etc.
```

Integration tests that need the database use a separate helper that opens a real connection to a test database:

**`tests/IntegrationTestCase.php`:**

```php
<?php

abstract class IntegrationTestCase extends \PHPUnit\Framework\TestCase
{
    protected function setUp(): void
    {
        global $mysqlconnectionref, $include_prefix;
        $include_prefix = __DIR__ . '/../';

        // Point at the test database defined in tests/config/config.inc.php
        require_once __DIR__ . '/config/config.inc.php';
        require_once __DIR__ . '/../lib/database.php';

        OpenConnection();

        // Wrap each test in a transaction so changes are always rolled back
        mysqli_begin_transaction($mysqlconnectionref);
    }

    protected function tearDown(): void
    {
        global $mysqlconnectionref;
        mysqli_rollback($mysqlconnectionref);
        CloseConnection();
    }
}
```

**`tests/config/config.inc.php`** points to a dedicated test database (separate from dev):

```php
<?php
define('DB_HOST', getenv('TEST_DB_HOST') ?: 'ultiorganizer-db');
define('DB_USER', getenv('TEST_DB_USER') ?: 'ultiorganizer');
define('DB_PASSWORD', getenv('TEST_DB_PASSWORD') ?: 'ultiorganizer');
define('DB_DATABASE', getenv('TEST_DB_DATABASE') ?: 'ultiorganizer_test');
define('BASEURL', 'http://localhost');
// ... other required constants
```

The transaction rollback in `tearDown` means every integration test starts with a clean database state without needing to truncate tables.

---

## Unit Tests (No Database)

These functions are completely pure — no globals, no DB, no session.

**`tests/Unit/ApiTest.php`** — `ApiHashToken()`:

```php
public function testHashTokenReturnsSha256(): void
{
    $this->assertSame(hash('sha256', 'mytoken'), ApiHashToken('mytoken'));
}

public function testHashTokenIsDeterministic(): void
{
    $this->assertSame(ApiHashToken('abc'), ApiHashToken('abc'));
}

public function testHashTokenDiffersForDifferentInputs(): void
{
    $this->assertNotSame(ApiHashToken('a'), ApiHashToken('b'));
}
```

**`tests/Unit/UserTest.php`** — password functions:

```php
// isLegacyMd5Hash
public function testRecognisesValidMd5Hash(): void
{
    $this->assertTrue(isLegacyMd5Hash(md5('password')));
}
public function testRejectsBcryptHash(): void
{
    $this->assertFalse(isLegacyMd5Hash(password_hash('password', PASSWORD_DEFAULT)));
}

// verifyUserPassword — pass null as userId to avoid the DB update path
public function testVerifiesCorrectBcryptPassword(): void
{
    $hash = password_hash('secret', PASSWORD_DEFAULT);
    $this->assertTrue(verifyUserPassword('secret', $hash, null));
}
public function testRejectsWrongPassword(): void
{
    $hash = password_hash('secret', PASSWORD_DEFAULT);
    $this->assertFalse(verifyUserPassword('wrong', $hash, null));
}
public function testVerifiesLegacyMd5Password(): void
{
    $this->assertTrue(verifyUserPassword('secret', md5('secret'), null));
}
public function testEmptyHashReturnsFalse(): void
{
    $this->assertFalse(verifyUserPassword('anything', '', null));
}
```

**`tests/Unit/CommonTest.php`** — utility functions:

```php
// SafeDivide
public function testDivisionByZeroReturnsZero(): void
{
    $this->assertSame(0, SafeDivide(10, 0));
}

// SecToMin
public function testSecToMin(): void
{
    $this->assertSame('1.30', SecToMin(90));
    $this->assertSame('0.05', SecToMin(5));
}

// TimeToSec
public function testTimeToSecMinutesOnly(): void
{
    $this->assertSame(120, TimeToSec('2'));      // "2" = 2 minutes
}
public function testTimeToSecMinutesAndSeconds(): void
{
    $this->assertSame(90, TimeToSec('1.30'));    // "mm.ss" format
}

// StripFromQueryString
public function testStripsParameter(): void
{
    $result = StripFromQueryString('?view=games&season=5&pool=3', 'season');
    $this->assertStringNotContainsString('season=5', $result);
    $this->assertStringContainsString('pool=3', $result);
}

// validEmail
public function testAcceptsValidEmail(): void
{
    $this->assertTrue(validEmail('user@example.com'));
}
public function testRejectsMissingAt(): void
{
    $this->assertFalse(validEmail('notanemail'));
}
public function testRejectsConsecutiveDots(): void
{
    $this->assertFalse(validEmail('user..name@example.com'));
}
```

---

## Integration Tests (Require Test Database)

**`tests/Integration/ApiTokenTest.php`** — the full token lifecycle:

```php
class ApiTokenTest extends IntegrationTestCase
{
    public function testCreateAndLookupToken(): void
    {
        $result = ApiTokenCreate('test label', 'installation', null);
        $this->assertArrayHasKey('token', $result);

        $row = ApiTokenLookup($result['token']);
        $this->assertNotNull($row);
        $this->assertSame('installation', $row['scope_type']);
    }

    public function testRevokedTokenReturnsNull(): void
    {
        $result = ApiTokenCreate('revokable', 'installation', null);
        ApiTokenSetRevoked($result['token_id'], 1);

        $this->assertNull(ApiTokenLookup($result['token']));
    }

    public function testDeletedTokenIsGone(): void
    {
        $result = ApiTokenCreate('deletable', 'installation', null);
        ApiTokenDelete($result['token_id']);

        $this->assertNull(ApiTokenLookup($result['token']));
    }
}
```

**`tests/Integration/RateLimitTest.php`** — rate limit logic:

```php
public function testFirstRequestIsAllowed(): void
{
    $result = ApiRateLimitCheck('test-key-' . uniqid(), 5, 60);
    $this->assertTrue($result['allowed']);
    $this->assertSame(4, $result['remaining']);
}

public function testExceedingLimitIsDenied(): void
{
    $key = 'test-key-' . uniqid();
    for ($i = 0; $i < 3; $i++) {
        ApiRateLimitCheck($key, 3, 60);
    }
    $result = ApiRateLimitCheck($key, 3, 60);
    $this->assertFalse($result['allowed']);
    $this->assertSame(0, $result['remaining']);
}
```

---

## Running Tests

```bash
# Unit tests only (no database needed)
./vendor/bin/phpunit --testsuite Unit

# Integration tests (requires test database)
./vendor/bin/phpunit --testsuite Integration

# All tests
./vendor/bin/phpunit
```

---

## What to Avoid

**Don't try to unit test DB-coupled lib functions by mocking.** Functions like `SeasonInfo()` or `GameResult()` are not worth the effort of building mock infrastructure for — they're a single SQL query away from having their entire logic exercised against a real database. Integration tests are the right tool for them.

**Don't add `die()` catching.** `DBQuery()` calls `die()` on failure. Don't try to work around it with custom error handlers in tests. If a query fails in an integration test, it should fail loudly. The rollback approach handles cleanup.

**Prioritise the API layer first.** The `api/v1/router.php` is the most at-risk code (most likely to be replaced during migration), so getting integration test coverage on `ApiTokenCreate/Lookup/Delete`, `ApiRateLimitCheck`, and the season/team/games query functions used by the API gives the best regression safety net for the migration phases described in [UPGRADE.md](UPGRADE.md).
