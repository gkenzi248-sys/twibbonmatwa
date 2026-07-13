/* ============================================
   TWIBBON MATWA 2026 - COMPLETE JAVASCRIPT
   Vanilla JS + Fabric.js
   ============================================ */

// ============================================
// 1. GLOBAL STATE & VARIABLES
// ============================================

let canvas = null;
let backgroundImage = null;
let frameOverlay = null;
let currentRole = null;
let currentFrame = null;
let isImageLoaded = false;

const ROLES = {
    peserta: {
        name: 'Peserta',
        frameFile: 'assets/twibbonpeserta.png',
        title: 'Editor Twibbon Peserta'
    },
    panitia: {
        name: 'Panitia',
        frameFile: 'assets/twibbonpanitia.png',
        title: 'Editor Twibbon Panitia'
    }
};

// ============================================
// 2. DOM ELEMENTS
// ============================================

const loadingScreen = document.getElementById('loadingScreen');
const landingPage = document.getElementById('landingPage');
const editorPage = document.getElementById('editorPage');
const roleSection = document.getElementById('roleSection');
const pesertaCard = document.getElementById('pesertaCard');
const panitiaCard = document.getElementById('panitiaCard');
const scrollToRoleBtn = document.getElementById('scrollToRoleBtn');
const backBtn = document.getElementById('backBtn');
const imageInput = document.getElementById('imageInput');
const zoomSlider = document.getElementById('zoomSlider');
const rotateSlider = document.getElementById('rotateSlider');
const opacitySlider = document.getElementById('opacitySlider');
const zoomValue = document.getElementById('zoomValue');
const rotateValue = document.getElementById('rotateValue');
const opacityValue = document.getElementById('opacityValue');
const downloadBtn = document.getElementById('downloadBtn');
const resetBtn = document.getElementById('resetBtn');
const loadingSpinner = document.getElementById('loadingSpinner');
const successMessage = document.getElementById('successMessage');
const errorMessage = document.getElementById('errorMessage');
const successText = document.getElementById('successText');
const errorText = document.getElementById('errorText');
const canvasHint = document.getElementById('canvasHint');
const editorTitle = document.getElementById('editorTitle');

// ============================================
// 3. INITIALIZATION
// ============================================

document.addEventListener('DOMContentLoaded', function() {
    initializeLoadingScreen();
    initializeEventListeners();
    initializeCanvas();
});

function initializeLoadingScreen() {
    // Loading screen automatically fades out after 2 seconds
    setTimeout(() => {
        loadingScreen.style.display = 'none';
        landingPage.style.display = 'block';
    }, 2000);
}

function initializeEventListeners() {
    // Scroll to role section
    scrollToRoleBtn.addEventListener('click', scrollToRoleSection);

    // Role selection
    document.querySelectorAll('[data-role]').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            selectRole(e.target.dataset.role);
        });
    });

    // Navigation
    backBtn.addEventListener('click', goToLanding);

    // Image upload
    imageInput.addEventListener('change', handleImageUpload);

    // Controls
    zoomSlider.addEventListener('input', handleZoomChange);
    rotateSlider.addEventListener('input', handleRotateChange);
    opacitySlider.addEventListener('input', handleOpacityChange);

    // Download & Reset
    downloadBtn.addEventListener('click', downloadImage);
    resetBtn.addEventListener('click', resetEditor);

    // Prevent default drag behavior
    document.addEventListener('dragover', (e) => e.preventDefault());
    document.addEventListener('drop', (e) => e.preventDefault());
}

function initializeCanvas() {
    const canvasElement = document.getElementById('fabricCanvas');
    
    if (!canvasElement) return;

    // Set canvas size (1:1 aspect ratio)
    const container = canvasElement.parentElement;
    let size = Math.min(container.clientWidth, container.clientHeight);
    
    // Ensure minimum size
    size = Math.max(size, 300);

    canvasElement.width = size;
    canvasElement.height = size;

    // Initialize Fabric.js canvas
    canvas = new fabric.Canvas('fabricCanvas', {
        backgroundColor: '#101A2B',
        selection: true,
        preserveObjectStacking: true,
        renderOnAddRemove: false
    });

    // Handle window resize
    window.addEventListener('resize', debounce(() => {
        resizeCanvas();
    }, 250));
}

function resizeCanvas() {
    if (!canvas) return;

    const canvasElement = document.getElementById('fabricCanvas');
    const container = canvasElement.parentElement;
    let size = Math.min(container.clientWidth, container.clientHeight);
    
    size = Math.max(size, 300);

    canvas.setWidth(size);
    canvas.setHeight(size);
    canvas.renderAll();
}

// ============================================
// 4. NAVIGATION FUNCTIONS
// ============================================

function scrollToRoleSection() {
    roleSection.scrollIntoView({ behavior: 'smooth' });
}

function selectRole(role) {
    if (!ROLES[role]) return;

    currentRole = role;
    currentFrame = ROLES[role].frameFile;

    // Visual feedback
    if (role === 'peserta') {
        pesertaCard.classList.add('active');
        panitiaCard.classList.remove('active');
    } else {
        panitiaCard.classList.add('active');
        pesertaCard.classList.remove('active');
    }

    // Show editor
    setTimeout(() => {
        landingPage.style.display = 'none';
        editorPage.style.display = 'flex';
        editorTitle.textContent = ROLES[role].title;
        
        // Resize canvas after display change
        setTimeout(() => {
            resizeCanvas();
        }, 100);
    }, 300);
}

function goToLanding() {
    editorPage.style.display = 'none';
    landingPage.style.display = 'block';
    resetEditor();
}

function resetEditor() {
    if (canvas) {
        canvas.clear();
    }
    backgroundImage = null;
    frameOverlay = null;
    isImageLoaded = false;
    imageInput.value = '';
    zoomSlider.value = 1;
    rotateSlider.value = 0;
    opacitySlider.value = 1;
    updateControlValues();
    canvasHint.style.display = 'flex';
}

// ============================================
// 5. IMAGE UPLOAD & HANDLING
// ============================================

function handleImageUpload(event) {
    const file = event.target.files[0];

    if (!file) return;

    // Validate file
    if (!file.type.startsWith('image/')) {
        showError('Pilih file gambar yang valid');
        return;
    }

    if (file.size > 10 * 1024 * 1024) { // 10MB limit
        showError('Ukuran gambar harus kurang dari 10MB');
        return;
    }

    const reader = new FileReader();

    reader.onload = function(e) {
        loadImageToCanvas(e.target.result);
    };

    reader.onerror = function() {
        showError('Gagal membaca file gambar');
    };

    reader.readAsDataURL(file);
}

function loadImageToCanvas(imageUrl) {
    showLoading(true);

    fabric.Image.fromURL(imageUrl, function(img) {
        try {
            // Remove previous image
            if (backgroundImage) {
                canvas.remove(backgroundImage);
            }

            // Scale image to fit canvas
            const canvasSize = canvas.width;
            const maxDim = Math.max(img.width, img.height);
            const scale = (canvasSize * 0.9) / maxDim;

            img.scale(scale);
            img.set({
                left: canvasSize / 2,
                top: canvasSize / 2,
                originX: 'center',
                originY: 'center',
                selectable: true,
                evented: true,
                hasControls: true,
                hasBorders: true
            });

            // Add to canvas
            canvas.add(img);
            backgroundImage = img;
            isImageLoaded = true;

            // Load frame overlay
            loadFrameOverlay();

            // Hide hint
            canvasHint.style.display = 'none';

            // Reset controls
            zoomSlider.value = 1;
            rotateSlider.value = 0;
            opacitySlider.value = 1;
            updateControlValues();

            canvas.renderAll();
            showLoading(false);
            showSuccess('Foto berhasil dimuat!');

        } catch (error) {
            console.error('Error loading image:', error);
            showError('Gagal memuat gambar');
            showLoading(false);
        }
    }, {
        crossOrigin: 'anonymous'
    });
}

// ============================================
// 6. FRAME OVERLAY HANDLING
// ============================================

function loadFrameOverlay() {
    if (!currentFrame) return;

    showLoading(true);

    fabric.Image.fromURL(currentFrame, function(frameImg) {
        try {
            // Remove previous frame
            if (frameOverlay) {
                canvas.remove(frameOverlay);
            }

            const canvasSize = canvas.width;

            // Scale frame to fit canvas
            frameImg.scale(canvasSize / frameImg.width);
            frameImg.set({
                left: canvasSize / 2,
                top: canvasSize / 2,
                originX: 'center',
                originY: 'center',
                selectable: false,
                evented: false,
                hasControls: false,
                hasBorders: false
            });

            // Add frame to canvas
            canvas.add(frameImg);
            frameOverlay = frameImg;

            // Ensure frame stays on top
            canvas.bringToFront(frameOverlay);
            canvas.sendToBack(backgroundImage);

            canvas.renderAll();
            showLoading(false);

        } catch (error) {
            console.error('Error loading frame:', error);
            showError('Gagal memuat frame');
            showLoading(false);
        }
    }, {
        crossOrigin: 'anonymous'
    });
}

// ============================================
// 7. CONTROL HANDLERS
// ============================================

function handleZoomChange(event) {
    if (!backgroundImage) return;

    const zoomLevel = parseFloat(event.target.value);
    const baseScale = (canvas.width * 0.9) / Math.max(backgroundImage.width, backgroundImage.height);
    const newScale = baseScale * zoomLevel;

    backgroundImage.scale(newScale);
    zoomValue.textContent = Math.round(zoomLevel * 100) + '%';
    canvas.renderAll();
}

function handleRotateChange(event) {
    if (!backgroundImage) return;

    const rotation = parseFloat(event.target.value);
    backgroundImage.set({ angle: rotation });
    rotateValue.textContent = rotation + '°';
    canvas.renderAll();
}

function handleOpacityChange(event) {
    if (!backgroundImage) return;

    const opacity = parseFloat(event.target.value);
    backgroundImage.set({ opacity: opacity });
    opacityValue.textContent = Math.round(opacity * 100) + '%';
    canvas.renderAll();
}

function updateControlValues() {
    zoomValue.textContent = Math.round(zoomSlider.value * 100) + '%';
    rotateValue.textContent = rotateSlider.value + '°';
    opacityValue.textContent = Math.round(opacitySlider.value * 100) + '%';
}

// ============================================
// 8. DOWNLOAD FUNCTIONALITY
// ============================================

function downloadImage() {
    if (!isImageLoaded) {
        showError('Silakan upload foto terlebih dahulu');
        return;
    }

    showLoading(true);

    try {
        // Export canvas as PNG (1080x1080 high quality)
        const dataURL = canvas.toDataURL({
            format: 'png',
            quality: 1,
            multiplier: 1
        });

        // Create download link
        const link = document.createElement('a');
        link.href = dataURL;
        link.download = `twibbon-matwa-${currentRole}-${Date.now()}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        showLoading(false);
        showSuccess('Twibbon berhasil diunduh!');

    } catch (error) {
        console.error('Error downloading image:', error);
        showError('Gagal mengunduh gambar');
        showLoading(false);
    }
}

// ============================================
// 9. UI FEEDBACK FUNCTIONS
// ============================================

function showLoading(show) {
    loadingSpinner.style.display = show ? 'flex' : 'none';
}

function showSuccess(message) {
    successText.textContent = '✓ ' + message;
    successMessage.style.display = 'block';

    setTimeout(() => {
        successMessage.style.display = 'none';
    }, 3000);
}

function showError(message) {
    errorText.textContent = '✗ ' + message;
    errorMessage.style.display = 'block';

    setTimeout(() => {
        errorMessage.style.display = 'none';
    }, 3000);
}

// ============================================
// 10. UTILITY FUNCTIONS
// ============================================

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Prevent accidental page navigation
window.addEventListener('beforeunload', (e) => {
    if (isImageLoaded) {
        e.preventDefault();
        e.returnValue = '';
    }
});

// ============================================
// 11. KEYBOARD SHORTCUTS
// ============================================

document.addEventListener('keydown', (e) => {
    // ESC to go back
    if (e.key === 'Escape' && editorPage.style.display !== 'none') {
        goToLanding();
    }

    // CTRL+S or CMD+S to download
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        downloadImage();
    }
});

// ============================================
// 12. MOBILE OPTIMIZATIONS
// ============================================

function isMobileDevice() {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
}

if (isMobileDevice()) {
    // Disable pinch zoom on canvas
    document.addEventListener('touchmove', (e) => {
        if (e.touches.length > 1) {
            e.preventDefault();
        }
    }, { passive: false });

    // Optimize canvas size on mobile
    document.addEventListener('DOMContentLoaded', () => {
        setTimeout(() => {
            resizeCanvas();
        }, 500);
    });
}

// ============================================
// 13. LOGGING
// ============================================

console.log('✓ TWIBBON MATWA 2026 - Initialized Successfully');
console.log('Current Role:', currentRole);
console.log('Available Roles:', Object.keys(ROLES));
