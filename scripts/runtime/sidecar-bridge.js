function getNewTabButton() {
    return document.querySelector('[data-testid="side-panel-new-tab-button"], [data-testid="aux-pane-new-tab-button"]');
}

function findBestThemerSlot() {
    const iframes = Array.from(document.querySelectorAll('[data-testid="sidecar-iframe-slot"] iframe[src*="agy-themer"]'));
    if (!iframes.length) return null;
    const convMatch = location.pathname.match(/\/c\/([^/?#]+)/);
    const convId = convMatch ? convMatch[1] : null;
    if (convId) {
        const matched = iframes.find(f => f.src.includes(convId));
        if (matched) return matched.closest('[data-testid="sidecar-iframe-slot"]');
    }
    return iframes[iframes.length - 1].closest('[data-testid="sidecar-iframe-slot"]');
}

function positionThemerSlot(themerSlot) {
    if (!themerSlot) return;
    const rightCol = document.querySelector('.agy-sidebar-right') ||
                     document.querySelector('[data-side-panel-body]')?.parentElement;
    const offsetParent = themerSlot.offsetParent || themerSlot.parentElement;

    if (rightCol && offsetParent) {
        const rightRect = rightCol.getBoundingClientRect();
        const parentRect = offsetParent.getBoundingClientRect();
        if (rightRect.width > 50) {
            themerSlot.style.display = 'flex';
            themerSlot.style.visibility = 'visible';
            themerSlot.style.position = 'absolute';
            themerSlot.style.left = Math.max(0, Math.round(rightRect.left - parentRect.left)) + 'px';
            themerSlot.style.top = (Math.max(0, Math.round(rightRect.top - parentRect.top)) + 40) + 'px';
            themerSlot.style.width = Math.round(rightRect.width) + 'px';
            themerSlot.style.height = Math.max(100, Math.round(rightRect.height - 40)) + 'px';
            themerSlot.style.right = 'auto';
            themerSlot.style.bottom = 'auto';
            themerSlot.style.pointerEvents = 'auto';
            themerSlot.style.zIndex = '40';
            return;
        }
    }

    themerSlot.style.display = 'flex';
    themerSlot.style.visibility = 'visible';
    themerSlot.style.position = 'absolute';
    themerSlot.style.top = '40px';
    themerSlot.style.left = '0';
    themerSlot.style.right = '0';
    themerSlot.style.bottom = '0';
    themerSlot.style.width = '100%';
    themerSlot.style.height = 'calc(100% - 40px)';
    themerSlot.style.pointerEvents = 'auto';
    themerSlot.style.zIndex = '40';
}

function syncToSidecars(type, payload) {
    const slots = document.querySelectorAll('[data-testid="sidecar-iframe-slot"]');
    for (const s of slots) {
        const iframe = s.querySelector('iframe');
        if (iframe?.contentWindow) {
            try {
                iframe.contentWindow.postMessage({ type, payload }, '*');
            } catch {}
        }
    }
}

function mountNativeTab() {
    const newTabBtn = getNewTabButton();
    if (!newTabBtn) return null;
    const tabList = newTabBtn.previousElementSibling;
    if (!tabList) return null;

    let tabBtn = document.getElementById('agy-themer-tab-button');
    if (!tabBtn) {
        tabBtn = document.createElement('button');
        tabBtn.type = 'button';
        tabBtn.id = 'agy-themer-tab-button';
        tabBtn.setAttribute('data-tab-id', 'agy-themer');
        tabBtn.title = '美化控制中心';
        tabBtn.className = 'agy-aux-tab relative py-1 cursor-pointer rounded-lg overflow-hidden text-sm flex items-center group shrink-0 border-none text-left outline-none pl-1.5 pr-2 gap-1 text-secondary-foreground hover:text-foreground hover:bg-secondary';
        tabBtn.innerHTML = `
            <div class="relative flex items-center justify-center w-4 h-4">
                <span style="font-size: 13px; line-height: 1;">🎨</span>
            </div>
            <div title="美化控制中心" class="whitespace-nowrap">美化控制中心</div>
            <div class="can-hover:opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 group-has-[:focus-visible]:opacity-100 has-[:focus-visible]:opacity-100 absolute top-0 bottom-0 right-0 flex items-center pr-1.5 pl-4 rounded-r-lg z-10" style="background: linear-gradient(to right, transparent 0%, var(--secondary) 25%);">
                <span role="button" tabindex="0" id="agy-tab-close-btn" aria-label="Close 美化控制中心" class="flex items-center justify-center p-0.5 rounded text-muted-foreground hover:text-foreground hover:bg-border cursor-pointer border-none bg-transparent outline-none">
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 -960 960 960" fill="currentColor">
                        <path d="M480-437.85L277.08-234.92q-8.31,8.31-20.88,8.5t-21.27-8.5T226.23-256t8.69-21.08L437.85-480L234.92-682.92q-8.31-8.31-8.5-20.88t8.5-21.27T256-733.77t21.08,8.69L480-522.15L682.92-725.08q8.31-8.31 20.88-8.5t21.27,8.5T733.77-704t-8.69,21.08L522.15-480L725.08-277.08q8.31,8.31 8.5,20.88t-8.5,21.27T704-226.23t-21.08-8.69L480-437.85Z"></path>
                    </svg>
                </span>
            </div>
        `;

        tabBtn.onclick = (e) => {
            if (e.target.closest('#agy-tab-close-btn')) {
                e.stopPropagation();
                closeSidecarPanel(true);
            } else {
                openSidecarPanel();
            }
        };

        tabList.insertBefore(tabBtn, tabList.firstChild);
        tabList.scrollLeft = 0;

        if (!tabList.__agy_themer_bound) {
            tabList.__agy_themer_bound = true;
            tabList.addEventListener('click', (e) => {
                const clickedTab = e.target.closest('button');
                if (clickedTab && clickedTab.id !== 'agy-themer-tab-button' && clickedTab !== getNewTabButton()) {
                    closeSidecarPanel(false);
                }
            });
        }
    }
    return tabBtn;
}

function openSidecarPanel() {
    const auxBtn = document.querySelector('[data-testid="toggle-aux-sidebar"], button[aria-label="Toggle Auxiliary Pane"], button[aria-label*="Side Panel"]');
    const rightCol = document.querySelector('.agy-sidebar-right');
    if (rightCol && rightCol.getBoundingClientRect().width < 50) {
        auxBtn?.click();
    }

    const newTabBtn = getNewTabButton();
    const tabList = newTabBtn?.previousElementSibling;
    const tabHeader = newTabBtn?.parentElement;
    const tabBody = tabHeader?.nextElementSibling || document.querySelector('[data-side-panel-body]');

    const tabBtn = mountNativeTab();
    if (tabBtn && tabList) {
        Array.from(tabList.children).forEach(child => {
            if (child !== tabBtn) {
                child.classList.remove('bg-secondary', 'text-foreground', 'agy-aux-tab-active');
                child.classList.add('text-secondary-foreground');
            }
        });
        tabBtn.classList.add('bg-secondary', 'text-foreground', 'agy-aux-tab-active');
        tabBtn.classList.remove('text-secondary-foreground');
        tabBtn.scrollIntoView({ behavior: 'auto', block: 'nearest', inline: 'nearest' });
        tabList.scrollLeft = 0;
    }

    if (tabBody) tabBody.style.display = 'none';

    const themerSlot = findBestThemerSlot();
    document.querySelectorAll('[data-testid="sidecar-iframe-slot"]').forEach(slot => {
        if (slot === themerSlot) return;
        const iframe = slot.querySelector('iframe');
        const isThemer = iframe?.src?.includes('agy-themer');
        if (isThemer) {
            slot.style.display = 'none';
            slot.style.pointerEvents = 'none';
        } else if (slot.style.display !== 'none' && getComputedStyle(slot).display !== 'none') {
            slot.dataset.agyHiddenByThemer = '1';
            slot.style.display = 'none';
            slot.style.visibility = 'hidden';
            slot.style.pointerEvents = 'none';
        }
    });

    if (themerSlot) positionThemerSlot(themerSlot);

    const switchSidecarPanel = document.getElementById('agy-switch-sidecar-panel');
    if (switchSidecarPanel) switchSidecarPanel.checked = true;
    currentConfig.sidecarOpen = true;
}

function closeSidecarPanel(removeTab = true) {
    const newTabBtn = getNewTabButton();
    const tabList = newTabBtn?.previousElementSibling;
    const tabHeader = newTabBtn?.parentElement;
    const tabBody = tabHeader?.nextElementSibling || document.querySelector('[data-side-panel-body]');

    document.querySelectorAll('[data-testid="sidecar-iframe-slot"]').forEach(slot => {
        const iframe = slot.querySelector('iframe');
        const isThemer = iframe?.src?.includes('agy-themer');
        if (isThemer) {
            slot.style.display = 'none';
            slot.style.pointerEvents = 'none';
        } else if (slot.dataset.agyHiddenByThemer === '1') {
            delete slot.dataset.agyHiddenByThemer;
            slot.style.display = 'block';
            slot.style.visibility = 'visible';
            slot.style.pointerEvents = 'auto';
        }
    });

    if (tabBody) tabBody.style.removeProperty('display');

    const themerBtn = document.getElementById('agy-themer-tab-button');
    const nativeThemerTab = !themerBtn
        ? (document.querySelector('[data-testid*="sidecar__agy-themer"], [data-tab-id*="agy-themer"]') ||
           (tabList
               ? Array.from(tabList.children).find(c =>
                     c.dataset?.testid?.includes('agy-themer') ||
                     c.dataset?.tabId?.includes('agy-themer') ||
                     c.textContent?.includes('美化控制中心') ||
                     c.classList.contains('bg-secondary') ||
                     c.getAttribute('aria-selected') === 'true'
                 )
               : null))
        : null;

    if (themerBtn) {
        if (removeTab) {
            themerBtn.remove();
        } else {
            themerBtn.classList.remove('bg-secondary', 'text-foreground', 'agy-aux-tab-active');
            themerBtn.classList.add('text-secondary-foreground');
        }
    }

    const sibling = tabList
        ? Array.from(tabList.children).find(c =>
              c.id !== 'agy-themer-tab-button' &&
              c !== nativeThemerTab &&
              !c.dataset?.testid?.includes('agy-themer') &&
              !c.dataset?.tabId?.includes('agy-themer') &&
              !c.textContent?.includes('美化控制中心')
          )
        : null;

    if (nativeThemerTab) {
        if (sibling) {
            sibling.click();
        } else {
            const closeIcon = nativeThemerTab.querySelector('button, [aria-label*="Close"], [aria-label*="关闭"]');
            if (closeIcon) {
                closeIcon.click();
            } else {
                document.querySelector('[data-testid="toggle-aux-sidebar"]')?.click();
            }
        }
    } else if (sibling) {
        sibling.classList.add('bg-secondary', 'text-foreground');
        sibling.classList.remove('text-secondary-foreground');
        sibling.scrollIntoView({ behavior: 'auto', block: 'nearest', inline: 'nearest' });
    }

    const switchSidecarPanel = document.getElementById('agy-switch-sidecar-panel');
    if (switchSidecarPanel) switchSidecarPanel.checked = false;
    currentConfig.sidecarOpen = false;
}
