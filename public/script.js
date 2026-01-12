document.addEventListener('DOMContentLoaded', function() {
    const tabs = document.querySelectorAll('.tab');
    const tabContents = document.querySelectorAll('.tab-content');
    const inputCode = document.getElementById('input-code');
    const outputCode = document.getElementById('output-code');
    const obfuscateBtn = document.getElementById('obfuscate-btn');
    const uploadBtn = document.getElementById('upload-btn');
    const fileInput = document.getElementById('file-input');
    const dropArea = document.getElementById('drop-area');
    const fileInfo = document.getElementById('file-info');
    const copyBtn = document.getElementById('copy-btn');
    const downloadBtn = document.getElementById('download-btn');
    const clearBtn = document.getElementById('clear-btn');
    const sampleBtn = document.getElementById('sample-code');
    const loader = document.getElementById('loader');
    const resultSection = document.getElementById('result-section');
    const resultLevel = document.getElementById('result-level');
    const resultSize = document.getElementById('result-size');
    const resultTime = document.getElementById('result-time');

    let currentFile = null;

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const tabId = tab.getAttribute('data-tab');
            
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            
            tabContents.forEach(content => {
                content.classList.remove('active');
                if (content.id === `${tabId}-tab`) {
                    content.classList.add('active');
                }
            });
        });
    });

    sampleBtn.addEventListener('click', () => {
        const sampleCode = `// Sample JavaScript Code
function calculateSum(a, b) {
    return a + b;
}

const multiply = (x, y) => x * y;

class Calculator {
    constructor(name) {
        this.name = name;
    }
    
    greet() {
        return \`Hello from \${this.name} Calculator!\`;
    }
}

// ES Module export
export { calculateSum, multiply, Calculator };

// CommonJS style export
if (typeof module !== 'undefined') {
    module.exports = { calculateSum, multiply, Calculator };
}`;
        
        inputCode.value = sampleCode;
        inputCode.focus();
    });

    obfuscateBtn.addEventListener('click', async () => {
        const code = inputCode.value.trim();
        if (!code) {
            alert('Please enter some JavaScript code first!');
            return;
        }

        const level = document.getElementById('level').value;
        await obfuscateCode(code, level, 'manual');
    });

    fileInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            handleFileSelect(e.target.files[0]);
        }
    });

    dropArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropArea.classList.add('dragover');
    });

    dropArea.addEventListener('dragleave', () => {
        dropArea.classList.remove('dragover');
    });

    dropArea.addEventListener('drop', (e) => {
        e.preventDefault();
        dropArea.classList.remove('dragover');
        
        if (e.dataTransfer.files.length > 0) {
            handleFileSelect(e.dataTransfer.files[0]);
        }
    });

    dropArea.addEventListener('click', () => {
        fileInput.click();
    });

    function handleFileSelect(file) {
        const allowedExtensions = ['js', 'mjs', 'cjs'];
        const extension = file.name.split('.').pop().toLowerCase();
        
        if (!allowedExtensions.includes(extension)) {
            alert('Please upload only JavaScript files (.js, .mjs, .cjs)');
            return;
        }

        currentFile = file;
        fileInfo.textContent = `Selected: ${file.name} (${formatBytes(file.size)})`;
        uploadBtn.disabled = false;
    }

    uploadBtn.addEventListener('click', async () => {
        if (!currentFile) {
            alert('Please select a file first!');
            return;
        }

        const reader = new FileReader();
        reader.onload = async (e) => {
            const code = e.target.result;
            const level = document.getElementById('file-level').value;
            await obfuscateCode(code, level, 'file', currentFile.name);
        };
        reader.readAsText(currentFile);
    });

    copyBtn.addEventListener('click', () => {
        outputCode.select();
        document.execCommand('copy');
        
        const originalText = copyBtn.innerHTML;
        copyBtn.innerHTML = '<i class="fas fa-check"></i> Copied!';
        copyBtn.classList.add('btn-success');
        
        setTimeout(() => {
            copyBtn.innerHTML = originalText;
            copyBtn.classList.remove('btn-success');
        }, 2000);
    });

    downloadBtn.addEventListener('click', () => {
        const blob = new Blob([outputCode.value], { type: 'application/javascript' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `obfuscated-${Date.now()}.js`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    });

    clearBtn.addEventListener('click', () => {
        outputCode.value = '';
        resultSection.classList.add('hidden');
    });

    async function obfuscateCode(code, level, sourceType, filename = null) {
        try {
            showLoader();
            
            let result;
            let endpoint = '/api/obfuscate';
            
            if (sourceType === 'file') {
                endpoint = '/api/upload';
                const formData = new FormData();
                formData.append('file', currentFile);
                formData.append('level', level);
                
                const response = await fetch(endpoint, {
                    method: 'POST',
                    body: formData
                });
                
                result = await response.json();
            } else {
                const response = await fetch(endpoint, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ code, level })
                });
                
                result = await response.json();
            }

            if (result.status !== 200) {
                throw new Error(result.error || 'Failed to obfuscate');
            }

            outputCode.value = result.result;
            
            resultLevel.textContent = `Level: ${result.level.toUpperCase()}`;
            resultSize.textContent = `Size: ${formatBytes(result.obfuscatedSize || Buffer.byteLength(result.result))}`;
            resultTime.textContent = `Time: ${new Date(result.timestamp).toLocaleTimeString()}`;
            
            resultSection.classList.remove('hidden');
            resultSection.scrollIntoView({ behavior: 'smooth' });
            
        } catch (error) {
            console.error('Error:', error);
            alert(`Error: ${error.message}`);
        } finally {
            hideLoader();
        }
    }

    function showLoader() {
        loader.classList.remove('hidden');
    }

    function hideLoader() {
        loader.classList.add('hidden');
    }

    function formatBytes(bytes, decimals = 2) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const dm = decimals < 0 ? 0 : decimals;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
    }

    const style = document.createElement('style');
    style.textContent = `
        .btn-success {
            background: #28a745 !important;
            color: white !important;
        }
    `;
    document.head.appendChild(style);
});