const API_BASE_URL = 'http://localhost:2093/api';

const handleResponse = async (response) => {
    if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: response.statusText }));
        
        let errorMessage = errorData.message || `HTTP error! status: ${response.status}`;

        if (Array.isArray(errorData)) {
            // Handle Identity errors
            errorMessage = errorData.map(e => e.description || JSON.stringify(e)).join(', ');
        } else if (typeof errorData === 'object' && errorData !== null && !errorData.message) {
            // Handle ModelState errors or other object-based errors
            // Check for 'errors' property common in ValidationProblemDetails
            const validationErrors = errorData.errors || errorData;
            const messages = [];
            for (const key in validationErrors) {
                if (Array.isArray(validationErrors[key])) {
                    messages.push(...validationErrors[key]);
                } else if (typeof validationErrors[key] === 'string') {
                    messages.push(validationErrors[key]);
                }
            }
            if (messages.length > 0) {
                errorMessage = messages.join(', ');
            }
        }

        throw new Error(errorMessage);
    }
    if (response.status === 204) return null;
    return response.json();
};

const getHeaders = () => {
    const token = localStorage.getItem('token');
    const headers = {
        'Content-Type': 'application/json',
    };
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
};

export const apiFetch = async (endpoint, options = {}) => {
    const url = `${API_BASE_URL}${endpoint}`;
    const response = await fetch(url, {
        ...options,
        headers: {
            ...getHeaders(),
            ...options.headers,
        },
    });
    return handleResponse(response);
};

export const apiFetchFormData = async (endpoint, formData, options = {}) => {
    const url = `${API_BASE_URL}${endpoint}`;
    const token = localStorage.getItem('token');
    const headers = { ...options.headers };
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }
    const response = await fetch(url, {
        ...options,
        method: options.method || 'POST',
        body: formData,
        headers,
        // Note: Don't set Content-Type for FormData, browser will set it with boundary
    });
    return handleResponse(response);
};
