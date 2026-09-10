import * as React from 'react'

import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Text,
} from '@react-email/components'

interface RecoveryEmailProps {
  siteName: string
  confirmationUrl: string
}

export const RecoveryEmail = ({
  siteName,
  confirmationUrl,
}: RecoveryEmailProps) => (
  <Html lang="en" dir="ltr">
    <Head>
      <style>{darkModeCss}</style>
    </Head>
    <Preview>Reset your password for {siteName}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={h1}>Reset your password</Heading>
        <Text style={text}>
          We received a request to reset your password for {siteName}. Click
          the button below to choose a new password.
        </Text>
        <Button className="dm-btn" style={button} href={confirmationUrl}>
          Reset Password
        </Button>
        <Text style={footer}>
          If you didn't request a password reset, you can safely ignore this
          email. Your password will not be changed.
        </Text>
      </Container>
    </Body>
  </Html>
)

export default RecoveryEmail

const main = { backgroundColor: '#171018', fontFamily: "Georgia, 'Times New Roman', serif" }
const container = { padding: '32px 28px', backgroundColor: '#35202F', borderRadius: '18px', maxWidth: '540px' }
const h1 = {
  fontSize: '22px',
  fontWeight: 'bold' as const,
  color: '#F1E7DF',
  margin: '0 0 20px',
}
const text = {
  fontSize: '14px',
  color: '#E4D5CE',
  lineHeight: '1.5',
  margin: '0 0 25px',
}
const button = {
  backgroundColor: '#B95D72',
  color: '#F1E7DF',
  fontSize: '14px',
  border: '1px solid #B95D72',
  borderRadius: '8px',
  padding: '12px 20px',
  textDecoration: 'none',
}
const footer = { fontSize: '12px', color: '#D8B56D', margin: '30px 0 0' }
// Rendered as a text child, which React may HTML-escape: keep this CSS free of >, &, and quotes.
const darkModeCss = `
  @media (prefers-color-scheme: dark) {
    .dm-btn { background-color: #D8B56D !important; color: #171018 !important; }
  }
  [data-ogsc] .dm-btn { background-color: #D8B56D !important; color: #171018 !important; }
  [data-ogsb] .dm-btn { background-color: #D8B56D !important; color: #171018 !important; }
`
