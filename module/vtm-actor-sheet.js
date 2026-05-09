export class VtmActorSheet extends ActorSheet {
  static get defaultOptions() {
    return foundry.utils.mergeObject(super.defaultOptions, {
      classes: ["vtm", "sheet", "actor"],
      template: "systems/vtm3-custom/templates/actor-sheet.html",
      width: 800,
      height: 900
    });
  }

  getData() {
    const context = super.getData();
    // ПОМИЛКА БУЛА ТУТ: У нових версіях Foundry дані лежать в context.actor.system
    context.systemData = context.actor.system; 
    return context;
  }

  activateListeners(html) {
    super.activateListeners(html);

    html.find('.stat-row .dot-bar').click(ev => {
      ev.preventDefault();
      
      if (!this.isEditable) return;

      const bar = ev.currentTarget;
      const row = bar.closest('.stat-row');
      
      const fieldName = row.dataset.name;
      const max = parseInt(row.dataset.max) || 8;
      
      const rect = bar.getBoundingClientRect();
      const clickX = ev.clientX - rect.left;
      const width = rect.width;
      
      let newValue = Math.ceil((clickX / width) * max);
      
      // ПОМИЛКА БУЛА ТУТ: row.dataset.value повертає рядок, а не число
      const currentValue = parseInt(row.dataset.value); 
      if (newValue === 1 && currentValue === 1) {
        newValue = 0;
      }

      // Оновлюємо дані через об'єкт
      this.actor.update({ [fieldName]: newValue });
    });
  }
}