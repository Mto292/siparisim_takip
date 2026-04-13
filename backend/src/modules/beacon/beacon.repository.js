const store = require('../../shared/store');

class BeaconRepository {
  getWhitelist() {
    return store.getBeaconWhitelist();
  }

  setWhitelist(list) {
    store.setBeaconWhitelist(list);
  }
}

module.exports = new BeaconRepository();
