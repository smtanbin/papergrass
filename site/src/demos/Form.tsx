import { Button, Form, Message, NumberInput, NumberType, Schema, StringType, toaster } from 'papergrass';

export default function Demo() {
  const { StringType, NumberType } = Schema.Types;
  const model = Schema.Model({ name: StringType().isRequired(), email: StringType().isRequired().isEmail(), age: NumberType().min(18) });
  return (
    <Form model={model} onSubmit={v => toaster.push(<Message type="success">{JSON.stringify(v)}</Message>)}>
      <Form.ErrorSummary />
      <Form.Group controlId="name"><Form.Label>Name</Form.Label><Form.Control name="name" /></Form.Group>
      <Form.Group controlId="email"><Form.Label>Email</Form.Label><Form.Control name="email" /><Form.HelpText>We never share it.</Form.HelpText></Form.Group>
      <Form.Group controlId="age"><Form.Label>Age</Form.Label><Form.Control name="age" accepter={NumberInput} /></Form.Group>
      <Button appearance="primary" type="submit">Submit</Button>
    </Form>
  );
}
