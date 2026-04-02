const cds = require('@sap/cds')

module.exports = cds.service.impl(function () {

  // Welcome endpoint (tenant-aware)
  this.on('Welcome', (req) => {
    const tenant = req.tenant || cds.context.tenant

    return `Welcome ${tenant} 🚀`
  })

})