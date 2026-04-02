const express = require('express')
const cds = require('@sap/cds')

// 🔐 sanitize tenant id
function normalizeTenant(id) {
  return (id || 'public').replace(/[^a-zA-Z0-9_]/g, '_')
}

cds.on('bootstrap', app => {
  console.log('✅ server.js bootstrap loaded')

  app.use(express.json())

  //////////////////////////////////////////////////////
  // 🔍 LOG REQUESTS
  //////////////////////////////////////////////////////
  app.use((req, res, next) => {
    console.log('🌐 Incoming request:', req.method, req.url)
    next()
  })

  //////////////////////////////////////////////////////
  // ✅ TENANT ONBOARDING (SUBSCRIBE)
  //////////////////////////////////////////////////////
  app.put('/callback/v1.0/tenants/:tenant', async (req, res) => {

    const tenant = normalizeTenant(req.params.tenant)
    const subdomain = req.body?.subscribedSubdomain

    console.log(`➡️ Onboarding tenant: ${tenant}`)

    if (!subdomain) {
      return res.status(400).send('Missing subscribedSubdomain')
    }

    try {
      console.log('🚀 Creating schema...')
      await cds.run(`CREATE SCHEMA IF NOT EXISTS "${tenant}"`)

      console.log('📦 Loading CDS model...')
      const model = await cds.load('*')

      console.log('⚙️ Compiling model...')
      const statements = cds.compile.to.sql(model, {
  dialect: 'postgres'
})

      console.log('🧱 Creating tables in schema...')

      for (let stmt of statements) {

        // inject schema into tables
        stmt = stmt.replace(
          /CREATE TABLE\s+"?(\w+)"?/i,
          `CREATE TABLE "${tenant}"."$1"`
        )

        // inject schema into views (optional)
        stmt = stmt.replace(
          /CREATE VIEW\s+"?(\w+)"?/i,
          `CREATE VIEW "${tenant}"."$1"`
        )

        await cds.run(stmt)
      }

      console.log(`✅ Tenant ready: ${tenant}`)

      const tenantUrl =
        `https://${subdomain}-cap-saas-approuter.cfapps.ap10.hana.ondemand.com`

      res.status(200).send(tenantUrl)

    } catch (error) {
      console.error('❌ Onboarding failed:', error)
      res.status(500).send(error.message)
    }
  })

  //////////////////////////////////////////////////////
  // ❌ TENANT OFFBOARDING (UNSUBSCRIBE)
  //////////////////////////////////////////////////////
  app.delete('/callback/v1.0/tenants/:tenant', async (req, res) => {

    const tenant = normalizeTenant(req.params.tenant)

    console.log(`⬅️ Offboarding tenant: ${tenant}`)

    try {
      await cds.run(`DROP SCHEMA IF EXISTS "${tenant}" CASCADE`)
      console.log(`✅ Schema removed: ${tenant}`)

      res.status(200).json({ status: 'OK' })

    } catch (error) {
      console.error('❌ Offboarding failed:', error)
      res.status(500).send(error.message)
    }
  })

  //////////////////////////////////////////////////////
  // 📦 REQUIRED BY SAAS REGISTRY
  //////////////////////////////////////////////////////
  app.get('/callback/v1.0/dependencies', (req, res) => {
    console.log('📦 getDependencies called')
    res.status(200).json([])
  })
})

//////////////////////////////////////////////////////
// 🔥 SCHEMA SWITCHING (PER REQUEST)
//////////////////////////////////////////////////////
cds.on('served', () => {
  cds.db.before('*', async (req) => {

    // ❗ CRITICAL: skip onboarding + system calls
    if (!req.tenant || req.tenant === 't0') {
      console.log('⏭ Skipping schema switch (provider/onboarding)')
      return
    }

    const tenant = normalizeTenant(req.tenant)

    console.log(`🔀 Using schema: ${tenant}`)

    try {
      await cds.run(`SET search_path TO "${tenant}"`)
    } catch (err) {
      console.error(`❌ Failed to switch schema: ${tenant}`, err)
      throw err
    }
  })
})

module.exports = cds.server