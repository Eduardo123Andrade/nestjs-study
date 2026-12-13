import { IsNumberString, Matches } from 'class-validator';

export class FilterTaskIdDto {
  @IsNumberString()
  @Matches(/^[1-9]\d*$/, {
    message:
      'O valor deve ser uma string numérica inteira e positiva (maior que 0)',
  })
  id: string;
}
