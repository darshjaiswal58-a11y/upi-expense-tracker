// frontend/script.js

// --- THEME SWITCHER LOGIC ---
const themeSwitcher = document.getElementById('theme-switcher');
const body = document.body;

function applySavedTheme() {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
        body.classList.add('dark-mode');
    }
}

themeSwitcher.addEventListener('click', () => {
    body.classList.toggle('dark-mode');
    if (body.classList.contains('dark-mode')) {
        localStorage.setItem('theme', 'dark');
    } else {
        localStorage.setItem('theme', 'light');
    }
});

applySavedTheme();


// --- GET HTML ELEMENTS ---
const transactionForm = document.getElementById('transactionForm');
const smsInputElement = document.getElementById('smsInput');
const transactionListElement = document.getElementById('transactionList');
const spendingChartCanvas = document.getElementById('spendingChart').getContext('2d');

// --- GLOBAL VARIABLES ---
const BACKEND_URL = 'http://localhost:3000';
let spendingChart;
const CATEGORIES = ['Uncategorized', 'Food', 'Travel', 'Shopping', 'Groceries', 'Bills', 'Entertainment'];

// --- CORE FUNCTIONS TO UPDATE THE WEBPAGE ---
function addTransactionToList(transaction) {
    const list = transactionListElement;
    if (list.querySelector('p')) {
        list.innerHTML = '';
    }
    const item = document.createElement('div');
    item.className = 'transaction-item';
    item.id = `transaction-${transaction.id}`;

    const categorySelect = document.createElement('select');
    CATEGORIES.forEach(cat => {
        const option = document.createElement('option');
        option.value = cat;
        option.text = cat;
        categorySelect.appendChild(option);
    });
    categorySelect.value = transaction.category;

    categorySelect.addEventListener('change', async (event) => {
        await updateTransactionCategory(transaction.id, event.target.value);
    });

    item.innerHTML = `
        <div class="merchant-details">
            <span class="merchant">${transaction.merchant_name}</span>
            <span class="date">${new Date(transaction.transaction_date).toLocaleDateString()}</span>
        </div>
        <div class="amount-details">
            <span class="amount">- ₹${parseFloat(transaction.amount).toFixed(2)}</span>
        </div>
    `;
    item.querySelector('.merchant-details').appendChild(categorySelect);

    list.prepend(item);
}

// --- API COMMUNICATION FUNCTIONS ---
async function fetchAndDisplayTransactions() {
    try {
        const response = await fetch(`${BACKEND_URL}/api/transactions`);
        const transactions = await response.json();
        transactionListElement.innerHTML = '';
        if (transactions.length === 0) {
            transactionListElement.innerHTML = '<p>No transactions yet.</p>';
        } else {
            transactions.forEach(addTransactionToList);
        }
    } catch (error) {
        console.error('Error fetching transactions:', error);
        transactionListElement.innerHTML = '<p>Could not load transactions. Is the backend server running?</p>';
    }
}

async function fetchAndDisplayDashboard() {
    try {
        const response = await fetch(`${BACKEND_URL}/api/dashboard-summary`);
        const summary = await response.json();

        document.getElementById('totalSpent').textContent = `₹${parseFloat(summary.stats.total_spending || 0).toFixed(2)}`;
        document.getElementById('transactionCount').textContent = summary.stats.transaction_count || 0;
        document.getElementById('averageSpend').textContent = `₹${parseFloat(summary.stats.average_transaction || 0).toFixed(2)}`;

        const byCategory = summary.byCategory;
        const labels = byCategory.map(item => item.category);
        const data = byCategory.map(item => parseFloat(item.total_spent));

        if (spendingChart) { spendingChart.destroy(); }

        spendingChart = new Chart(spendingChartCanvas, {
            type: 'pie',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Spending by Category',
                    data: data,
                    backgroundColor: ['#3498db', '#e74c3c', '#2ecc71', '#f1c40f', '#9b59b6', '#34495e', '#1abc9c'],
                }]
            },
            options: { responsive: true, plugins: { legend: { position: 'top' } } }
        });
    } catch (error) {
        console.error('Error fetching dashboard data:', error);
    }
}

async function updateTransactionCategory(id, newCategory) {
    try {
        await fetch(`${BACKEND_URL}/api/transactions/${id}/category`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ category: newCategory }),
        });
        fetchAndDisplayDashboard(); // Refresh dashboard
    } catch (error) {
        console.error('Error updating category:', error);
    }
}

// --- MAIN EVENT LISTENER FOR THE FORM ---
transactionForm.addEventListener('submit', async function (event) {
    event.preventDefault();
    const smsText = smsInputElement.value;
    if (smsText.trim() === '') return alert('Please paste an SMS message.');

    try {
        const response = await fetch(`${BACKEND_URL}/process-sms`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ smsBody: smsText }),
        });
        if (!response.ok) {
            const err = await response.json();
            throw new Error(err.message);
        }
        const result = await response.json();
        addTransactionToList(result.data);
        smsInputElement.value = '';
        fetchAndDisplayDashboard();
    } catch (error) {
        console.error('Error:', error);
        alert(`An error occurred: ${error.message}`);
    }
});

// --- INITIAL PAGE LOAD ---
fetchAndDisplayTransactions();
fetchAndDisplayDashboard();