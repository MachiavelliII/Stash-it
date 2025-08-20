// Wait for the popup's HTML to be fully loaded before running the script
document.addEventListener('DOMContentLoaded', () => {
    // Get references to the buttons and the list from the HTML
    const stashCurrentBtn = document.getElementById('stash-current-btn');
    const stashAllBtn = document.getElementById('stash-all-btn');
    const stashedTabsList = document.getElementById('stashed-tabs-list');
    const emptyMessage = document.getElementById('empty-message');

    /**
     * Renders the list of stashed tabs from storage into the popup's UI.
     */
    const renderStashedTabs = () => {
        // Use the Chrome Storage API to get the list of saved tabs.
        // It's asynchronous, so we provide a callback function.
        chrome.storage.local.get({ stashedTabs: [] }, (data) => {
            // Clear the current list to prevent duplicates
            stashedTabsList.innerHTML = '';
            const tabs = data.stashedTabs;

            // Show or hide the "empty" message based on whether tabs are saved
            if (tabs.length === 0) {
                stashedTabsList.appendChild(emptyMessage);
                emptyMessage.style.display = 'block';
            } else {
                emptyMessage.style.display = 'none';
            }

            // Loop through each saved tab and create a list item for it
            tabs.forEach((tab, index) => {
                const listItem = document.createElement('li');
                listItem.className = 'flex items-center justify-between bg-white p-3 rounded-lg shadow-sm hover:shadow-md transition-shadow duration-200';

                // Create a container for the favicon and link
                const linkContainer = document.createElement('div');
                linkContainer.className = 'flex items-center overflow-hidden';

                // Create an image element for the tab's favicon
                const favicon = document.createElement('img');
                favicon.src = `https://www.google.com/s2/favicons?domain=${tab.url}&sz=16`;
                favicon.className = 'w-4 h-4 mr-3 flex-shrink-0';
                favicon.onerror = () => { // Fallback if favicon fails to load
                    favicon.src = 'images/icon16.png';
                };

                // Create the link to the stashed tab
                const link = document.createElement('a');
                link.href = tab.url;
                link.textContent = tab.title || tab.url;
                link.className = 'text-gray-700 hover:text-indigo-600 truncate';
                link.target = '_blank'; // Ensure it opens in a new tab

                // When a stashed link is clicked, open it and remove it from the stash
                link.addEventListener('click', (e) => {
                    e.preventDefault();
                    chrome.tabs.create({ url: tab.url });
                    removeTab(index);
                });

                // Create the delete button for the stashed item
                const deleteBtn = document.createElement('button');
                deleteBtn.innerHTML = '&times;';
                deleteBtn.className = 'text-gray-400 hover:text-red-500 font-bold text-xl ml-3 px-2 rounded-full';
                
                // When the delete button is clicked, only remove the tab from the stash
                deleteBtn.addEventListener('click', () => {
                    removeTab(index);
                });

                // Assemble the list item
                linkContainer.appendChild(favicon);
                linkContainer.appendChild(link);
                listItem.appendChild(linkContainer);
                listItem.appendChild(deleteBtn);
                stashedTabsList.appendChild(listItem);
            });
        });
    };

    /**
     * Saves an array of tabs to chrome.storage.local.
     * @param {Array<Object>} tabsToSave - An array of tab objects to save.
     * @param {Array<number>} tabIdsToClose - An array of tab IDs to close after saving.
     */
    const saveAndCloseTabs = (tabsToSave, tabIdsToClose) => {
        chrome.storage.local.get({ stashedTabs: [] }, (data) => {
            // Add the new tabs to the existing list
            const updatedTabs = [...tabsToSave, ...data.stashedTabs];
            chrome.storage.local.set({ stashedTabs: updatedTabs }, () => {
                // After saving, close the original tabs and rerender the list
                if (tabIdsToClose.length > 0) {
                    chrome.tabs.remove(tabIdsToClose);
                }
                renderStashedTabs();
            });
        });
    };

    /**
     * Removes a specific tab from the stash by its index.
     * @param {number} indexToRemove - The index of the tab to remove from the array.
     */
    const removeTab = (indexToRemove) => {
        chrome.storage.local.get({ stashedTabs: [] }, (data) => {
            // Filter out the tab at the specified index
            const updatedTabs = data.stashedTabs.filter((_, index) => index !== indexToRemove);
            chrome.storage.local.set({ stashedTabs: updatedTabs }, renderStashedTabs);
        });
    };

    // Event listener for the "Stash Current" button
    stashCurrentBtn.addEventListener('click', () => {
        // Query for the currently active tab in the current window
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            const currentTab = tabs[0];
            if (currentTab) {
                const tabToSave = { title: currentTab.title, url: currentTab.url };
                saveAndCloseTabs([tabToSave], [currentTab.id]);
            }
        });
    });

    // Event listener for the "Stash All" button
    stashAllBtn.addEventListener('click', () => {
        // Query for all tabs in the current window
        chrome.tabs.query({ currentWindow: true }, (tabs) => {
            // Don't stash the "New Tab" page
            const tabsToStash = tabs
                .filter(tab => !tab.url.startsWith('chrome://newtab/'))
                .map(tab => ({ title: tab.title, url: tab.url }));
            
            const tabIdsToClose = tabs
                .filter(tab => !tab.url.startsWith('chrome://newtab/'))
                .map(tab => tab.id);

            if (tabsToStash.length > 0) {
                saveAndCloseTabs(tabsToStash, tabIdsToClose);
            }
        });
    });

    // Initial call to render the tabs when the popup is first opened
    renderStashedTabs();
});
