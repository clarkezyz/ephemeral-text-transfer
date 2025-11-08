<?php
/**
 * ZYZ DYNAMICS Secure Bridge - Revolutionary Anonymous Text Transfer
 * No accounts, no tracking, no permanent storage - just secure ephemeral text transfer
 * 
 * The tool that finally solves the universal problem of transferring text between devices
 * without compromising privacy or requiring identity.
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

class SecureBridge {
    private $dataDir;
    private $rateLimitFile;
    private $maxTextLength = 100000; // 100KB max text
    private $expirationTime = 3600; // 1 hour in seconds
    private $maxAttemptsPerIP = 10; // Rate limiting
    private $rateLimitWindow = 300; // 5 minutes
    
    public function __construct() {
        $this->dataDir = __DIR__ . '/bridge_data/';
        $this->rateLimitFile = $this->dataDir . 'rate_limits.json';
        
        // Create data directory if it doesn't exist
        if (!is_dir($this->dataDir)) {
            mkdir($this->dataDir, 0755, true);
        }
        
        // Clean up expired entries on every request
        $this->cleanupExpired();
    }
    
    /**
     * Store text with two-field password system
     */
    public function storeText($number, $password, $text) {
        try {
            // Validate inputs
            $validation = $this->validateInputs($number, $password, $text);
            if (!$validation['valid']) {
                return $this->errorResponse($validation['message']);
            }
            
            // Check rate limiting
            if (!$this->checkRateLimit()) {
                return $this->errorResponse('Too many attempts. Please wait before trying again.');
            }
            
            // Create secure hash from both fields
            $key = $this->createSecureKey($number, $password);
            
            // Check if key already exists (prevent overwrites)
            $filename = $this->dataDir . $key . '.json';
            if (file_exists($filename)) {
                return $this->errorResponse('A text entry already exists with this combination. Try a different number/password.');
            }
            
            // Encrypt the text (because we're paranoid about security)
            $encryptedText = $this->encryptText($text, $number . $password);
            
            // Create storage entry
            $entry = [
                'encrypted_text' => $encryptedText,
                'created_at' => time(),
                'expires_at' => time() + $this->expirationTime,
                'ip_hash' => hash('sha256', $this->getClientIP()), // For abuse tracking only
                'retrieval_count' => 0
            ];
            
            // Store the entry
            if (file_put_contents($filename, json_encode($entry)) === false) {
                return $this->errorResponse('Failed to store text. Please try again.');
            }
            
            return $this->successResponse([
                'message' => 'Text stored successfully!',
                'expires_in_minutes' => floor($this->expirationTime / 60),
                'key_hint' => substr($key, 0, 8) . '...' // For debugging/confirmation
            ]);
            
        } catch (Exception $e) {
            error_log('SecureBridge Store Error: ' . $e->getMessage());
            return $this->errorResponse('An unexpected error occurred.');
        }
    }
    
    /**
     * Retrieve text with two-field password system
     */
    public function retrieveText($number, $password) {
        try {
            // Validate inputs (no text validation needed for retrieval)
            if (empty($number) || empty($password)) {
                return $this->errorResponse('Both number and password are required.');
            }
            
            // Check rate limiting
            if (!$this->checkRateLimit()) {
                return $this->errorResponse('Too many attempts. Please wait before trying again.');
            }
            
            // Create secure key
            $key = $this->createSecureKey($number, $password);
            $filename = $this->dataDir . $key . '.json';
            
            // Check if file exists
            if (!file_exists($filename)) {
                return $this->errorResponse('No text found with this number/password combination.');
            }
            
            // Load and validate entry
            $entry = json_decode(file_get_contents($filename), true);
            if (!$entry) {
                unlink($filename); // Clean up corrupted file
                return $this->errorResponse('Corrupted entry found and removed.');
            }
            
            // Check expiration
            if ($entry['expires_at'] < time()) {
                unlink($filename);
                return $this->errorResponse('Text has expired and been automatically deleted.');
            }
            
            // Decrypt the text
            $decryptedText = $this->decryptText($entry['encrypted_text'], $number . $password);
            if ($decryptedText === false) {
                return $this->errorResponse('Failed to decrypt text. Invalid password combination.');
            }
            
            // Update retrieval count
            $entry['retrieval_count']++;
            file_put_contents($filename, json_encode($entry));
            
            // Calculate time remaining
            $timeRemaining = $entry['expires_at'] - time();
            
            return $this->successResponse([
                'text' => $decryptedText,
                'created_at' => date('Y-m-d H:i:s', $entry['created_at']),
                'expires_in_minutes' => floor($timeRemaining / 60),
                'retrieval_count' => $entry['retrieval_count']
            ]);
            
        } catch (Exception $e) {
            error_log('SecureBridge Retrieve Error: ' . $e->getMessage());
            return $this->errorResponse('An unexpected error occurred.');
        }
    }
    
    /**
     * Get system status and statistics
     */
    public function getStatus() {
        $files = glob($this->dataDir . '*.json');
        $activeEntries = 0;
        $totalSize = 0;
        
        foreach ($files as $file) {
            if (basename($file) === 'rate_limits.json') continue;
            
            $entry = json_decode(file_get_contents($file), true);
            if ($entry && $entry['expires_at'] > time()) {
                $activeEntries++;
                $totalSize += strlen($entry['encrypted_text']);
            }
        }
        
        return $this->successResponse([
            'active_entries' => $activeEntries,
            'total_storage_bytes' => $totalSize,
            'expiration_time_hours' => $this->expirationTime / 3600,
            'max_text_length' => $this->maxTextLength,
            'uptime_message' => 'ZYZ Secure Bridge operational - Privacy guaranteed'
        ]);
    }
    
    /**
     * Create secure key from number and password
     */
    private function createSecureKey($number, $password) {
        // Combine with salt and hash multiple times for security
        $salt = 'ZYZ_BRIDGE_IMPOSSIBLE_SECURITY_2025';
        $combined = $salt . $number . ':' . $password . $salt;
        
        // Multiple rounds of hashing for security
        $hash = hash('sha256', $combined);
        for ($i = 0; $i < 1000; $i++) {
            $hash = hash('sha256', $hash . $combined);
        }
        
        return $hash;
    }
    
    /**
     * Encrypt text using simple but effective encryption
     */
    private function encryptText($text, $key) {
        $iv = random_bytes(16);
        $encryptedData = openssl_encrypt($text, 'AES-256-CBC', hash('sha256', $key), 0, $iv);
        return base64_encode($iv . $encryptedData);
    }
    
    /**
     * Decrypt text
     */
    private function decryptText($encryptedText, $key) {
        $data = base64_decode($encryptedText);
        $iv = substr($data, 0, 16);
        $encrypted = substr($data, 16);
        return openssl_decrypt($encrypted, 'AES-256-CBC', hash('sha256', $key), 0, $iv);
    }
    
    /**
     * Validate all inputs for security
     */
    private function validateInputs($number, $password, $text) {
        // Check required fields
        if (empty($number) || empty($password) || empty($text)) {
            return ['valid' => false, 'message' => 'Number, password, and text are all required.'];
        }
        
        // Validate number field
        if (!preg_match('/^[0-9]{1,10}$/', $number)) {
            return ['valid' => false, 'message' => 'Number must be 1-10 digits only.'];
        }
        
        // Validate password field (allow alphanumeric + basic symbols)
        if (!preg_match('/^[a-zA-Z0-9@#$%^&*()_+\-=\[\]{}|;:,.<>?]{1,100}$/', $password)) {
            return ['valid' => false, 'message' => 'Password contains invalid characters or is too long.'];
        }
        
        // Check text length
        if (strlen($text) > $this->maxTextLength) {
            return ['valid' => false, 'message' => 'Text is too long. Maximum ' . number_format($this->maxTextLength) . ' characters.'];
        }
        
        // Basic XSS prevention
        if (preg_match('/<script|javascript:|data:|vbscript:/i', $text)) {
            return ['valid' => false, 'message' => 'Text contains potentially harmful content.'];
        }
        
        return ['valid' => true, 'message' => 'Valid'];
    }
    
    /**
     * Rate limiting to prevent abuse
     */
    private function checkRateLimit() {
        $ip = $this->getClientIP();
        $ipHash = hash('sha256', $ip);
        
        $rateLimits = [];
        if (file_exists($this->rateLimitFile)) {
            $rateLimits = json_decode(file_get_contents($this->rateLimitFile), true) ?: [];
        }
        
        $now = time();
        $windowStart = $now - $this->rateLimitWindow;
        
        // Clean old entries and count recent attempts
        $recentAttempts = 0;
        foreach ($rateLimits as $timestamp => $storedIpHash) {
            if ($timestamp < $windowStart) {
                unset($rateLimits[$timestamp]);
            } elseif ($storedIpHash === $ipHash) {
                $recentAttempts++;
            }
        }
        
        // Check if rate limit exceeded
        if ($recentAttempts >= $this->maxAttemptsPerIP) {
            return false;
        }
        
        // Add current attempt
        $rateLimits[$now] = $ipHash;
        
        // Save updated rate limits
        file_put_contents($this->rateLimitFile, json_encode($rateLimits));
        
        return true;
    }
    
    /**
     * Clean up expired entries
     */
    private function cleanupExpired() {
        $files = glob($this->dataDir . '*.json');
        $now = time();
        $cleaned = 0;
        
        foreach ($files as $file) {
            if (basename($file) === 'rate_limits.json') continue;
            
            $entry = json_decode(file_get_contents($file), true);
            if (!$entry || $entry['expires_at'] < $now) {
                unlink($file);
                $cleaned++;
            }
        }
        
        // Also clean old rate limit entries
        if (file_exists($this->rateLimitFile)) {
            $rateLimits = json_decode(file_get_contents($this->rateLimitFile), true) ?: [];
            $windowStart = $now - $this->rateLimitWindow;
            $originalCount = count($rateLimits);
            
            foreach ($rateLimits as $timestamp => $ipHash) {
                if ($timestamp < $windowStart) {
                    unset($rateLimits[$timestamp]);
                }
            }
            
            if (count($rateLimits) !== $originalCount) {
                file_put_contents($this->rateLimitFile, json_encode($rateLimits));
            }
        }
    }
    
    /**
     * Get client IP address
     */
    private function getClientIP() {
        $ipKeys = ['HTTP_CF_CONNECTING_IP', 'HTTP_X_FORWARDED_FOR', 'HTTP_X_FORWARDED', 'HTTP_X_CLUSTER_CLIENT_IP', 'HTTP_FORWARDED_FOR', 'HTTP_FORWARDED', 'REMOTE_ADDR'];
        
        foreach ($ipKeys as $key) {
            if (array_key_exists($key, $_SERVER) === true) {
                $ip = $_SERVER[$key];
                if (strpos($ip, ',') !== false) {
                    $ip = trim(explode(',', $ip)[0]);
                }
                if (filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE) !== false) {
                    return $ip;
                }
            }
        }
        
        return $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    }
    
    /**
     * Standard success response
     */
    private function successResponse($data) {
        return [
            'success' => true,
            'data' => $data,
            'timestamp' => time()
        ];
    }
    
    /**
     * Standard error response
     */
    private function errorResponse($message) {
        return [
            'success' => false,
            'error' => $message,
            'timestamp' => time()
        ];
    }
}

// Main request handling
try {
    $bridge = new SecureBridge();
    $method = $_SERVER['REQUEST_METHOD'];
    $response = null;
    
    if ($method === 'POST') {
        $input = json_decode(file_get_contents('php://input'), true);
        $action = $input['action'] ?? '';
        
        switch ($action) {
            case 'store':
                $response = $bridge->storeText(
                    $input['number'] ?? '',
                    $input['password'] ?? '',
                    $input['text'] ?? ''
                );
                break;
                
            case 'retrieve':
                $response = $bridge->retrieveText(
                    $input['number'] ?? '',
                    $input['password'] ?? ''
                );
                break;
                
            default:
                $response = ['success' => false, 'error' => 'Invalid action'];
        }
    } elseif ($method === 'GET') {
        $response = $bridge->getStatus();
    } else {
        $response = ['success' => false, 'error' => 'Method not allowed'];
    }
    
    echo json_encode($response);
    
} catch (Exception $e) {
    error_log('SecureBridge Fatal Error: ' . $e->getMessage());
    echo json_encode([
        'success' => false,
        'error' => 'System error occurred',
        'timestamp' => time()
    ]);
}
?>