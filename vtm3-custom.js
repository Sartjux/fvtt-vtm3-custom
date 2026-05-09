class VtmActorSheet extends ActorSheet {
    static get defaultOptions() {
        return foundry.utils.mergeObject(super.defaultOptions, {
            classes: ["vtm", "sheet", "actor"], 
            template: "systems/vtm3-custom/templates/actor-sheet.html",
            width: 800, height: 900,
            tabs: [{ navSelector: ".sheet-tabs", contentSelector: ".sheet-body", initial: "stats" }],
            dragDrop: [{ dragSelector: ".item-list .item, .vtm-disciplines-list .item", dropSelector: null }], 
            submitOnChange: true, closeOnSubmit: false
        });
    }

    getData() {
        const data = super.getData();
        data.systemData = data.actor.system; 

        let damageArr = foundry.utils.getProperty(data.systemData, "advantages.health.damage");
        if (!Array.isArray(damageArr) || damageArr.length !== 7) damageArr = [0, 0, 0, 0, 0, 0, 0]; 
        
        const totalWounds = damageArr.filter(d => d > 0).length;
        const hStates = ["Неушкоджений", "Забій", "Поранений", "Травмований", "Покалічений", "Тяжко поранений", "Скалічений", "Недієздатний"];
        const hPenalties = ["0", "0", "-1", "-1", "-2", "-2", "-5", "Неможливо діяти"];

        data.healthStatus = hStates[totalWounds];
        data.healthPenalty = hPenalties[totalWounds];

        const damageSymbols = ["", "/", "X", "✱"];
        let healthBoxes = [];
        for (let i = 0; i < 7; i++) {
            healthBoxes.push({ index: i, val: damageArr[i], symbol: damageSymbols[damageArr[i]], colorClass: `h-color-${i + 1}` });
        }
        data.healthBoxes = healthBoxes;

        // --- СЛОВНИК ПІДКАЗОК ДЛЯ ЗДІБНОСТЕЙ ---
        data.statDesc = {
            // Таланти
            "Атлетика": "Біг, стрибки, плавання, лазіння та загальна фізична підготовка.",
            "Бійка": "Рукопашний бій без зброї: кулаки, ноги, укуси або кігті.",
            "Емпатія": "Здатність розуміти чужі емоції та мотиви, розпізнавати брехню.",
            "Експресія": "Акторська гра, ораторське мистецтво, вміння переконувати натовп.",
            "Залякування": "Здатність змусити інших коритися вам через страх та погрози.",
            "Лідерство": "Вміння вести за собою, командувати та надихати інших.",
            "Хитрість": "Вміння брехати, маніпулювати, приховувати мотиви та плести інтриги.",
            "Ухилення": "Здатність швидко уникати ударів, пострілів та інших небезпек.",
            "Інтуїція": "Уважність до деталей, здатність помітити засідку або приховану загрозу.",
            "Проникливість": "Вуличне чуття: знання кримінального світу, пошук інформаторів та чуток.",
            
            // Навички
            "Виживання": "Вміння виживати в дикій природі, знаходити укриття та орієнтуватися.",
            "Виконання": "Професійне мистецтво: гра на інструментах, співи, танці.",
            "Етикет": "Знання правил поведінки у вищому світі та при дворі Камарильї.",
            "Злодійство": "Злом замків, знешкодження сигналізацій, кишенькові крадіжки.",
            "Кермування": "Професійне водіння автомобілів, мотоциклів, участь у погонях.",
            "Прихованість": "Вміння непомітно пересуватися, ховатися в тінях та уникати уваги.",
            "Ремісництво": "Створення або ремонт речей, механізмів, вибухівки чи мистецьких виробів.",
            "Стрільба": "Володіння будь-якою вогнепальною зброєю: від пістолетів до снайперських гвинтівок.",
            "Тварини": "Вміння розуміти, заспокоювати та дресирувати тварин.",
            "Фехтування": "Бій з використанням холодної зброї: мечі, ножі, сокири, кілки.",
            
            // Знання
            "Академізм": "Гуманітарні знання, література, мистецтвознавство, філософія.",
            "Закони": "Розуміння юридичної системи смертних, робота з документами та судами.",
            "Інформатика": "Хакеринг, програмування, пошук даних в мережі та злом систем.",
            "Історія": "Знання минулого, включно з історією Світу Темряви та кланів вампірів.",
            "Медицина": "Надання першої допомоги смертним, знання анатомії (і того, як її зламати).",
            "Окультизм": "Знання про вампірів, магів, перевертнів, духів та містичні ритуали.",
            "Політика": "Розуміння механізмів влади, хто за ким стоїть у місті (як серед смертних, так і вампірів).",
            "Природознавство": "Біологія, хімія, фізика, проведення лабораторних досліджень.",
            "Розслідування": "Пошук доказів, криміналістика, аналіз місця злочину.",
            "Фінанси": "Розуміння економіки, відмивання грошей, гра на біржі, відстеження транзакцій."
        };

        return data;
    }

    activateListeners(html) {
        super.activateListeners(html);
        html.find('.dot-bar, .square-bar, .h-box').contextmenu(ev => ev.preventDefault());

        html.find('.dot-bar, .square-bar').mousedown(async (ev) => {
            ev.preventDefault(); ev.stopPropagation();
            if (!this.isEditable) return;
            const bar = ev.currentTarget; const row = bar.closest('.stat-row');
            if (!row) return;
            const fieldName = row.dataset.name; const max = parseInt(row.dataset.max) || 8;
            const itemId = row.dataset.itemId; 
            let currentValue = itemId ? foundry.utils.getProperty(this.actor.items.get(itemId), fieldName) : foundry.utils.getProperty(this.actor, fieldName);
            let newValue;
            if (ev.button === 2) newValue = Math.max(0, (currentValue || 0) - 1);
            else if (ev.button === 0) { 
                const rect = bar.getBoundingClientRect(); const clickX = ev.clientX - rect.left;
                newValue = Math.ceil((clickX / rect.width) * max);
                if (newValue === 1 && currentValue === 1) newValue = 0;
            } else return;

            if (itemId) {
                const item = this.actor.items.get(itemId);
                if (item) await item.update({ [fieldName]: newValue });
            } else await this.actor.update({ [fieldName]: newValue });
        });

        html.find('.h-box').mousedown(async (ev) => {
            ev.preventDefault(); if (!this.isEditable) return;
            const index = parseInt(ev.currentTarget.dataset.index); 
            let damageArr = foundry.utils.getProperty(this.actor, "system.advantages.health.damage") || [0,0,0,0,0,0,0];
            damageArr = [...damageArr]; 
            if (ev.button === 0) damageArr[index] = (damageArr[index] + 1) % 4;
            else if (ev.button === 2) damageArr[index] = (damageArr[index] + 3) % 4;
            else return;
            await this.actor.update({ "system.advantages.health.damage": damageArr });
        });

        html.find('.stat-row label').click(async (ev) => {
            const row = ev.currentTarget.closest('.stat-row');
            const dataName = row.dataset.name; if (!dataName) return; 
            const statName = ev.currentTarget.innerText.trim();
            const statValue = parseInt(row.dataset.value) || 0;
            const specInput = row.closest('.vtm-ability-block')?.querySelector('.spec-input');
            const specialization = specInput ? specInput.value : "";
            const isAbility = dataName.includes("abilities") || dataName.includes("virtues");
            this._showRollDialog(statName, statValue, isAbility, specialization);
        });

        // ПРЕДМЕТИ (Зброя, Броня, Дисципліни)
        html.find('.item-delete').click(ev => {
            const li = $(ev.currentTarget).parents(".item");
            this.actor.deleteEmbeddedDocuments("Item", [li.data("item-id")]);
        });

        html.find('.item-name-label').click(ev => {
            const li = $(ev.currentTarget).parents(".item");
            const item = this.actor.items.get(li.data("item-id"));
            if (item) item.sheet.render(true);
        });

        // КИДОК ПРЕДМЕТА (Іконка Кубика / Прицілу)
        html.find('.item-roll').click(ev => {
            ev.preventDefault();
            const li = $(ev.currentTarget).parents(".item");
            const item = this.actor.items.get(li.data("item-id"));
            if (!item) return;

            if (item.type === "weapon") {
                this._showWeaponAttackDialog(item);
            } else if (item.type === "discipline") {
                let poolText = item.system.pool ? ` (Пул: ${item.system.pool})` : "";
                this._showRollDialog(item.name + poolText, item.system.value, true);
            }
        });

        html.find('.roll-frenzy').click(ev => { ev.preventDefault(); this._showFrenzyDialog(); });
        html.find('.roll-soak').click(ev => { ev.preventDefault(); this._showSoakDialog(); });
    }

    async _showWeaponAttackDialog(item) {
        const dex = this.actor.system.attributes?.dexterity?.value || 0;
        const str = this.actor.system.attributes?.strength?.value || 0;
        const brawl = this.actor.system.abilities?.talents?.['Бійка'] || 0;
        const melee = this.actor.system.abilities?.skills?.['Фехтування'] || 0;
        const firearms = this.actor.system.abilities?.skills?.['Стрільба'] || 0;

        let diffButtons = "";
        for(let i=2; i<=10; i++) {
            let active = i === 6 ? "active" : "";
            diffButtons += `<button type="button" class="vtm-btn diff-btn ${active}" data-val="${i}">${i}</button>`;
        }

        const html = `
        <div class="vtm-roll-dialog">
            <div class="vtm-dialog-section" style="text-align:center; background: rgba(90,0,0,0.1);">
                <h3 style="margin-bottom: 5px;">Атака: ${item.name}</h3>
                <div style="color:#8a0303; font-weight:bold;">Шкода зброї: ${item.system.damage || "Не вказана"}</div>
            </div>
            <div class="vtm-dialog-section">
                <h3>Виберіть пул атаки (Атрибут + Навичка)</h3>
                <div class="attr-grid soak-type-grid" style="grid-template-columns: 1fr; gap: 8px;">
                    <button type="button" class="vtm-btn active" data-pool="${dex + firearms}" data-name="Спритність + Стрільба">Спритність + Стрільба (${dex + firearms})</button>
                    <button type="button" class="vtm-btn" data-pool="${dex + melee}" data-name="Спритність + Фехтування">Спритність + Фехтування (${dex + melee})</button>
                    <button type="button" class="vtm-btn" data-pool="${dex + brawl}" data-name="Спритність + Бійка">Спритність + Бійка (${dex + brawl})</button>
                    <button type="button" class="vtm-btn" data-pool="${str + brawl}" data-name="Сила + Бійка">Сила + Бійка (${str + brawl})</button>
                </div>
            </div>
            <div class="vtm-dialog-section">
                <label class="checkbox-label"><input type="checkbox" id="wp-weapon"> Сила Волі (+1 успіх)</label>
            </div>
            <div class="vtm-dialog-section">
                <h3>Складність</h3>
                <div class="diff-grid">${diffButtons}</div>
            </div>
        </div>`;

        new Dialog({
            title: `Атака: ${item.name}`,
            content: html,
            buttons: {
                roll: {
                    label: "Атакувати!",
                    callback: (html) => {
                        const diff = parseInt(html.find('.diff-btn.active').data('val')) || 6;
                        const useWp = html.find('#wp-weapon').is(':checked');
                        const activeBtn = html.find('.soak-type-grid .vtm-btn.active');
                        const basePool = parseInt(activeBtn.data('pool')) || 0;
                        const poolName = activeBtn.data('name');
                        
                        let pool = Math.max(1, basePool);
                        this._executeWeaponRoll(`Атака (${item.name})`, poolName, pool, diff, useWp, item.system.damage);
                    }
                },
                cancel: { label: "Закрити" }
            },
            render: (html) => {
                html.find('.diff-btn, .soak-type-grid .vtm-btn').click(ev => {
                    const btn = $(ev.currentTarget);
                    btn.closest('.vtm-dialog-section').find('.vtm-btn').removeClass('active');
                    btn.addClass('active');
                });
            }
        }).render(true);
    }

    async _showSoakDialog() {
        const stamina = this.actor.system.attributes?.stamina?.value || 0;
        
        let armorBonus = 0;
        this.actor.items.forEach(i => {
            if (i.type === "armor" && i.system.soak) {
                armorBonus += parseInt(i.system.soak);
            }
        });

        let diffButtons = "";
        for(let i=2; i<=10; i++) {
            let active = i === 6 ? "active" : "";
            diffButtons += `<button type="button" class="vtm-btn diff-btn ${active}" data-val="${i}">${i}</button>`;
        }

        const html = `
        <div class="vtm-roll-dialog">
            <div class="vtm-dialog-section">
                <h3>Пул: Витривалість (${stamina}) + Броня (${armorBonus}) = ${stamina + armorBonus}</h3>
                <label class="checkbox-label"><input type="checkbox" id="soak-wp"> Використати Силу Волі (+1 успіх)</label>
            </div>
            <div class="vtm-dialog-section">
                <h3>Виберіть тип пошкоджень</h3>
                <div class="attr-grid soak-type-grid" style="grid-template-columns: repeat(3, 1fr);">
                    <button type="button" class="vtm-btn active" data-type="bashing">Легкі</button>
                    <button type="button" class="vtm-btn" data-type="lethal">Тяжкі</button>
                    <button type="button" class="vtm-btn" data-type="aggravated">Губительні</button>
                </div>
            </div>
            <div class="vtm-dialog-section">
                <h3>Інші Бонуси (Міцність тощо)</h3>
                <input type="number" id="soak-bonus" value="0">
            </div>
            <div class="vtm-dialog-section">
                <h3>Складність</h3>
                <div class="diff-grid">${diffButtons}</div>
            </div>
        </div>`;

        new Dialog({
            title: "Перевірка на міцність (Soak)",
            content: html,
            buttons: {
                roll: {
                    label: "Бросок",
                    callback: (html) => {
                        const diff = parseInt(html.find('.diff-btn.active').data('val')) || 6;
                        const bonus = parseInt(html.find('#soak-bonus').val()) || 0;
                        const useWp = html.find('#soak-wp').is(':checked');
                        const dmgType = html.find('.soak-type-grid .vtm-btn.active').data('type');
                        const dmgTypeName = html.find('.soak-type-grid .vtm-btn.active').text();
                        
                        let pool = stamina + armorBonus + bonus;
                        if (dmgType === "aggravated") {
                            pool = bonus; 
                            if (pool <= 0 && !useWp) {
                                ui.notifications.warn("Губительну шкоду можна поглинати лише за допомогою спеціальних бонусів (Міцність)!");
                                return;
                            }
                        }
                        pool = Math.max(1, pool);
                        this._executeCustomRoll(`Поглинання (${dmgTypeName})`, pool, diff, useWp, false);
                    }
                },
                cancel: { label: "Закрити" }
            },
            render: (html) => {
                html.find('.diff-btn, .soak-type-grid .vtm-btn').click(ev => {
                    const btn = $(ev.currentTarget);
                    btn.closest('.vtm-dialog-section').find('.vtm-btn').removeClass('active');
                    btn.addClass('active');
                });
            }
        }).render(true);
    }

    async _showRollDialog(statName, statValue, isAbility, specialization = "") {
        const attrs = this.actor.system.attributes;
        const hasSpec = statValue >= 4 && specialization.length > 0;
        let damageArr = foundry.utils.getProperty(this.actor, "system.advantages.health.damage") || [0,0,0,0,0,0,0];
        const totalWounds = damageArr.filter(d => d > 0).length;
        const hPenalties = [0, 0, -1, -1, -2, -2, -5, -99];
        const penalty = hPenalties[totalWounds] || 0;

        if (penalty === -99) { ui.notifications.warn("Персонаж недієздатний!"); return; }

        let specHtml = (statValue >= 4) ? `<div class="vtm-dialog-section"><label class="checkbox-label"><input type="checkbox" id="use-spec" ${hasSpec ? 'checked' : ''}> Спеціалізація: <b>${specialization || "Майстерність"}</b> (10 = 2 успіхи)</label></div>` : "";

        let attrHtml = isAbility ? `
            <div class="vtm-dialog-section">
                <h3>Виберіть характеристику (Атрибут)</h3>
                <div class="attr-grid">
                    <button type="button" class="vtm-btn" data-val="${attrs.strength.value}" data-name="Сила">Сила</button>
                    <button type="button" class="vtm-btn" data-val="${attrs.charisma.value}" data-name="Харизма">Харизма</button>
                    <button type="button" class="vtm-btn" data-val="${attrs.perception.value}" data-name="Сприйняття">Сприйняття</button>
                    <button type="button" class="vtm-btn" data-val="${attrs.dexterity.value}" data-name="Спритність">Спритність</button>
                    <button type="button" class="vtm-btn" data-val="${attrs.manipulation.value}" data-name="Маніпуляція">Маніпуляція</button>
                    <button type="button" class="vtm-btn" data-val="${attrs.intelligence.value}" data-name="Інтелект">Інтелект</button>
                    <button type="button" class="vtm-btn" data-val="${attrs.stamina.value}" data-name="Витривалість">Витривалість</button>
                    <button type="button" class="vtm-btn" data-val="${attrs.appearance.value}" data-name="Зовнішність">Зовнішність</button>
                    <button type="button" class="vtm-btn" data-val="${attrs.wits.value}" data-name="Кмітливість">Кмітливість</button>
                </div>
            </div>` : "";

        let diffButtons = "";
        for(let i=2; i<=10; i++) {
            let active = i === 6 ? "active" : "";
            diffButtons += `<button type="button" class="vtm-btn diff-btn ${active}" data-val="${i}">${i}</button>`;
        }

        const html = `
        <div class="vtm-roll-dialog">
            <div class="vtm-dialog-section">
                <h3>Пул: ${statName} (${statValue})</h3>
                <label class="checkbox-label"><input type="checkbox" id="use-wp"> Сила Волі (+1 успіх)</label>
            </div>
            ${specHtml}
            ${attrHtml}
            <div class="vtm-dialog-section">
                <h3>Бонус/Штраф</h3>
                <input type="number" id="roll-bonus" value="0">
            </div>
            <div class="vtm-dialog-section">
                <label class="checkbox-label"><input type="checkbox" id="use-penalty" checked> Штраф поранень (${penalty})</label>
            </div>
            <div class="vtm-dialog-section">
                <h3>Складність</h3>
                <div class="diff-grid">${diffButtons}</div>
            </div>
        </div>`;

        new Dialog({
            title: `Кидок: ${statName}`,
            content: html,
            buttons: {
                roll: { 
                    label: "Бросок", 
                    callback: (html) => {
                        let attrVal = 0, attrName = "";
                        const activeAttr = html.find('.attr-grid .vtm-btn.active');
                        if(activeAttr.length > 0) { attrVal = parseInt(activeAttr.data('val')) || 0; attrName = " + " + activeAttr.data('name'); }
                        
                        const diff = parseInt(html.find('.diff-btn.active').data('val')) || 6;
                        const bonus = parseInt(html.find('#roll-bonus').val()) || 0;
                        const useWp = html.find('#use-wp').is(':checked');
                        const useSpec = html.find('#use-spec').is(':checked');
                        let currentPenalty = html.find('#use-penalty').is(':checked') ? penalty : 0;
                        let pool = Math.max(1, statValue + attrVal + bonus + currentPenalty);
                        
                        this._executeCustomRoll(`${statName}${attrName}${useSpec ? ' (Спец.)' : ''}`, pool, diff, useWp, useSpec);
                    }
                },
                cancel: { label: "Закрити" }
            },
            render: (html) => {
                html.find('.attr-grid .vtm-btn, .diff-btn').click(ev => {
                    const btn = $(ev.currentTarget);
                    if (btn.hasClass('diff-btn')) {
                        html.find('.diff-btn').removeClass('active'); btn.addClass('active');
                    } else {
                        if (btn.hasClass('active')) btn.removeClass('active');
                        else { html.find('.attr-grid .vtm-btn').removeClass('active'); btn.addClass('active'); }
                    }
                });
            }
        }).render(true);
    }

    async _executeWeaponRoll(title, subtitle, pool, diff, useWp, weaponDamage) {
        let roll = new Roll(`${pool}d10`);
        await roll.evaluate();
        let dice = roll.terms[0].results.map(r => r.result);
        let successes = 0, ones = 0;
        
        dice.forEach(d => {
            if (d >= diff) successes++;
            if (d === 10) successes++; 
            if (d === 1) ones++;
        });

        let total = successes - ones;
        if (useWp) total++; 

        let resultText = total > 0 ? `Попадання! (${total} успіхів)` : (total < 0 && successes === 0 && !useWp ? "КРИТИЧНИЙ ПРОМАХ!" : "Промах");
        let resultColor = total > 0 ? "#005a00" : (resultText === "КРИТИЧНИЙ ПРОМАХ!" ? "#000" : "#5a0000");

        let diceHtml = dice.map(d => {
            let color = d >= diff ? 'green' : (d === 1 ? 'red' : '#444');
            let weight = (d >= diff || d === 1) ? 'bold' : 'normal';
            return `<span style="display:inline-block; border: 1px solid #ccc; padding: 3px 8px; margin: 2px; border-radius: 4px; color: ${color}; font-weight: ${weight}; background: #fff;">${d}</span>`;
        }).join('');

        let damageHtml = total > 0 ? `<div style="margin-top:10px; background:rgba(90,0,0,0.1); padding:5px; border-radius:4px; font-weight:bold; color:#8a0303;">🩸 Шкода зброї: ${weaponDamage || "Не вказана"}</div>` : "";

        let chatHtml = `
        <div style="background: url('systems/vtm3-custom/img/parchment.png'); padding: 10px; border: 2px solid #5a0000; font-family: Palatino Linotype, serif;">
            <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 10px; border-bottom: 1px solid #5a0000; padding-bottom: 5px;">
                <img src="${this.actor.img}" width="40" height="40" style="border: 1px solid #5a0000; border-radius: 4px;"/>
                <div style="font-weight: bold; color: #5a0000;">${this.actor.name}</div>
            </div>
            <h3 style="margin: 0; color: #5a0000;">${title}</h3>
            <div style="font-size: 11px; margin-bottom: 5px;">${subtitle} | Складність: ${diff}</div>
            <div style="text-align: center;">${diceHtml}</div>
            <h3 style="text-align: center; margin-top: 10px; color: ${resultColor};">${resultText}</h3>
            ${damageHtml}
        </div>`;
        ChatMessage.create({ speaker: ChatMessage.getSpeaker({actor: this.actor}), content: chatHtml });
    }

    async _executeCustomRoll(title, pool, diff, useWp, useSpec) {
        let roll = new Roll(`${pool}d10`);
        await roll.evaluate();
        let dice = roll.terms[0].results.map(r => r.result);
        let successes = 0, ones = 0;
        
        dice.forEach(d => {
            if (d >= diff) successes++;
            if (useSpec && d === 10) successes++; 
            if (d === 1) ones++;
        });

        let total = successes - ones;
        if (useWp) total++; 

        let resultText = total > 0 ? `${total} Успіхів!` : (total < 0 && successes === 0 && !useWp ? "КРИТИЧНИЙ ПРОВАЛ!" : "Провал");
        let resultColor = total > 0 ? "#005a00" : (resultText === "КРИТИЧНИЙ ПРОВАЛ!" ? "#000" : "#5a0000");

        let diceHtml = dice.map(d => {
            let color = d >= diff ? 'green' : (d === 1 ? 'red' : '#444');
            let weight = (d >= diff || d === 1) ? 'bold' : 'normal';
            let border = (useSpec && d === 10) ? '2px solid gold' : '1px solid #ccc';
            return `<span style="display:inline-block; border: ${border}; padding: 3px 8px; margin: 2px; border-radius: 4px; color: ${color}; font-weight: ${weight}; background: #fff;">${d}</span>`;
        }).join('');

        let chatHtml = `
        <div style="background: url('systems/vtm3-custom/img/parchment.png'); padding: 10px; border: 2px solid #5a0000; font-family: Palatino Linotype, serif;">
            <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 10px; border-bottom: 1px solid #5a0000; padding-bottom: 5px;">
                <img src="${this.actor.img}" width="40" height="40" style="border: 1px solid #5a0000; border-radius: 4px;"/>
                <div style="font-weight: bold; color: #5a0000;">${this.actor.name}</div>
            </div>
            <h3 style="margin: 0; color: #5a0000;">${title}</h3>
            <div style="font-size: 11px; margin-bottom: 5px;">Пул: ${pool} | Складність: ${diff}</div>
            <div style="text-align: center;">${diceHtml}</div>
            <h3 style="text-align: center; margin-top: 10px; color: ${resultColor};">${resultText}</h3>
        </div>`;
        ChatMessage.create({ speaker: ChatMessage.getSpeaker({actor: this.actor}), content: chatHtml });
    }

    async _onSubmit(event, {updateData=null, preventClose=false, preventRender=false}={}) {
        const formData = super._getSubmitData(updateData);
        if (!formData.name || formData.name.trim() === "") formData.name = this.actor.name;
        return super._onSubmit(event, {updateData: formData, preventClose, preventRender});
    }
}

class VtmItemSheet extends ItemSheet {
    static get defaultOptions() {
        return foundry.utils.mergeObject(super.defaultOptions, {
            classes: ["vtm", "sheet", "item"], width: 500, height: 420,
            template: "systems/vtm3-custom/templates/item-sheet.html"
        });
    }
    getData() {
        const data = super.getData(); data.systemData = data.item.system;
        data.owner = this.item.isOwner; data.editable = this.isEditable;
        return data;
    }
}

Hooks.once('init', async function() {
    Actors.unregisterSheet("core", ActorSheet);
    Actors.registerSheet("vtm3-custom", VtmActorSheet, { types: ["vampire"], makeDefault: true, label: "VTM Custom Sheet" });
    Items.unregisterSheet("core", ItemSheet);
    Items.registerSheet("vtm3-custom", VtmItemSheet, { makeDefault: true, label: "VTM Custom Item Sheet" });
});

// --- НАЛАШТУВАННЯ КАСТОМНИХ КУБИКІВ ДЛЯ DICE SO NICE ---
Hooks.once('diceSoNiceReady', (dice3d) => {
    // Створюємо нову систему кубиків у меню
    dice3d.addSystem({id: "vtm-custom-dice", name: "Vampire Custom"}, "preferred");

    // Налаштовуємо грані для D10
    dice3d.addDicePreset({
        type: "d10",
        labels: [
            "systems/vtm3-custom/img/botch1.png", // Грань 1 (Провал)
            "2", "3", "4", "5", "6", "7", "8", "9", // Грані 2-9 (Цифри)
            "systems/vtm3-custom/img/crit10.png"  // Грань 10 (Критичний успіх)
        ],
        system: "vtm-custom-dice"
    });
});