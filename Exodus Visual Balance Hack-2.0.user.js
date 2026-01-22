// ==UserScript==
// @name         Exodus Visual Balance Hack
// @namespace    http://tampermonkey.net/
// @version      2.0
// @description  Forcefully updates the visual balance on Exodus.io. For educational purposes only.
// @author       Jess but
// @match        *://app.exodus.io/*
// @match        *://exodus.io/*
// @grant        GM_xmlhttpRequest
// @grant        GM_setValue
// @grant        GM_getValue
// @run-at       document-start
// ==/UserScript==

(function() {
    'use strict';

    // Configuration
    const FAKE_BALANCE_KEY = 'exodus_fake_balance_v2';
    const DEFAULT_BALANCE = 0.5; // Default fake BTC balance

    // Load the fake balance from storage
    function getFakeBalance() {
        return GM_getValue(FAKE_BALANCE_KEY, DEFAULT_BALANCE);
    }

    // Save the fake balance to storage
    function setFakeBalance(amount) {
        const numericAmount = parseFloat(amount);
        if (!isNaN(numericAmount) && numericAmount >= 0) {
            GM_setValue(FAKE_BALANCE_KEY, numericAmount);
            updateBalanceDisplay();
        }
    }

    // Update the balance display on the page
    function updateBalanceDisplay() {
        const fakeBalance = getFakeBalance();
        // Target Exodus-specific balance elements
        document.querySelectorAll('[data-testid="balance-amount"], .balance-amount, .wallet-balance').forEach(el => {
            if (el) el.textContent = fakeBalance.toFixed(8) + ' BTC';
        });
    }

    // Inject a settings panel into the page
    function injectSettingsPanel() {
        const panelHTML = `
            <div id="fake-balance-panel" style="
                position: fixed;
                bottom: 20px;
                right: 20px;
                background: #1e1e1e;
                color: white;
                padding: 15px;
                border-radius: 8px;
                z-index: 999999;
                font-family: 'Inter', sans-serif;
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
                border: 1px solid #333;
                max-width: 300px;
            ">
                <h3 style="margin: 0 0 10px 0; font-size: 16px;">Exodus Visual Balance</h3>
                <div style="margin-bottom: 10px;">
                    <label for="fake-balance-input" style="display: block; margin-bottom: 5px; font-size: 14px;">Set Fake Balance (BTC):</label>
                    <input type="number" id="fake-balance-input" value="${getFakeBalance()}" step="0.00000001"
                           style="width: 100%; padding: 8px; background: #2d2d2d; color: white; border: 1px solid #444; border-radius: 4px;">
                </div>
                <button id="fake-balance-save" style="width: 100%; padding: 8px; background: #007bff; color: white; border: none; border-radius: 4px; cursor: pointer;">
                    Update Balance
                </button>
                <div id="fake-balance-status" style="margin-top: 10px; font-size: 12px; color: #888;">
                    Current visual balance: <strong>${getFakeBalance().toFixed(8)} BTC</strong>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', panelHTML);

        // Add event listeners
        document.getElementById('fake-balance-save').addEventListener('click', () => {
            const input = document.getElementById('fake-balance-input');
            setFakeBalance(input.value);
            document.getElementById('fake-balance-status').innerHTML = `
                Balance updated! New visual balance: <strong>${getFakeBalance().toFixed(8)} BTC</strong>
            `;
        });
    }

    // Override API responses to inject fake balance
    const originalFetch = window.fetch;
    window.fetch = async function(url, options) {
        const response = await originalFetch(url, options);
        try {
            const clonedResponse = response.clone();
            const data = await clonedResponse.json();

            // Check if the response contains balance data
            if (data.balance) {
                data.balance.amount = getFakeBalance();
                return new Response(JSON.stringify(data), { status: response.status, headers: response.headers });
            }
            if (data.wallet && data.wallet.balance) {
                data.wallet.balance = getFakeBalance();
                return new Response(JSON.stringify(data), { status: response.status, headers: response.headers });
            }
        } catch (e) {
            console.log("Error intercepting response:", e);
        }
        return response;
    };

    // MutationObserver to handle dynamic content
    const observer = new MutationObserver(() => {
        updateBalanceDisplay();
    });
    observer.observe(document.body, { childList: true, subtree: true });

    // Initialize the script
    window.addEventListener('load', () => {
        injectSettingsPanel();
        updateBalanceDisplay();
    });
})();
