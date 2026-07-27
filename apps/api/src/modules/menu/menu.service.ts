export class MenuService {
  getCategories() {
    return [
      { id: 'sides', name: 'Sides' },
      { id: 'signature', name: 'Signature' },
      { id: 'desserts', name: 'Desserts' }
    ];
  }

  getItems() {
    return [
      { id: '1', name: 'Truffle Fries', price: 8, category: 'Sides', description: 'Crispy fries with truffle aioli.' },
      { id: '2', name: 'Beulah Steak Bowl', price: 16, category: 'Signature', description: 'Herb steak, rice, pickled slaw.' },
      { id: '3', name: 'Cocoa Tart', price: 7, category: 'Desserts', description: 'Dark chocolate tart and vanilla cream.' }
    ];
  }
}
